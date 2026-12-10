import { config as loadEnv } from "dotenv"
import { resolve } from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { PrismaClient } from "@prisma/client"
import { buildTestDatabaseUrl, truncateAllTables } from "@/test/integration-db"
import {
  postCashMovement,
  replaceCashMovements,
  reverseCashMovements,
} from "./cash-movement"
import { summarizeCashMovements } from "../../domain/cash-ledger"














loadEnv({ path: resolve(process.cwd(), ".env") })

const baseUrl = process.env.DATABASE_URL
if (!baseUrl) {
  throw new Error("[test:integration] DATABASE_URL no encontrada en .env")
}

const prisma = new PrismaClient({
  datasources: { db: { url: buildTestDatabaseUrl(baseUrl) } },
})

let branchId: string
let userId: string

async function seedBaseData() {
  const role = await prisma.role.create({ data: { name: "admin" } })
  const branch = await prisma.branch.create({ data: { name: "Sucursal Ledger Ops" } })
  const user = await prisma.user.create({
    data: {
      ci: "9988776",
      firstName: "Ledger",
      lastName: "Ops",
      email: "ledger-ops@test.local",
      password: "hash",
      status: "active",
      roleId: role.id,
      branchId: branch.id,
    },
  })
  branchId = branch.id
  userId = user.id
}

async function createOpenCashRecord(openingBalance = 1000) {
  return prisma.cashRecord.create({
    data: {
      date: new Date(),
      openingBalance,
      closingBalance: openingBalance,
      userId,
      branchId,
      status: "open",
    },
  })
}


function readLedger(cashRecordId: string, openingBalance: number) {
  return prisma.cashMovement.findMany({
    where: { cashRecordId },
    orderBy: { createdAt: "asc" },
  }).then((movements) =>
    summarizeCashMovements(
      openingBalance,
      movements.map((m) => ({
        direction: m.direction,
        amount: Number(m.amount),
        paymentMethod: m.paymentMethod,
        status: m.status,
      })),
    ),
  )
}



async function seedSale(cashRecordId: string, total: number, paymentMethod: string) {
  const sale = await prisma.sale.create({
    data: {
      date: new Date(),
      clientName: "Cliente Ops",
      sellerUserId: userId,
      subtotal: total,
      tax: 0,
      discount: 0,
      total,
      paymentMethod,
      branchId,
      status: "completada",
      cashRecordId,
    },
  })
  await postCashMovement(prisma, {
    idempotencyKey: `sale:${sale.id}:${paymentMethod}`,
    type: "sale",
    direction: "IN",
    amount: total,
    paymentMethod,
    cashRecordId,
    branchId,
    userId,
    referenceType: "sale",
    referenceId: sale.id,
  })
  return sale
}

async function seedExpense(cashRecordId: string, amount: number) {
  const expense = await prisma.expense.create({
    data: {
      date: new Date(),
      description: "Gasto de prueba",
      amount,
      category: "Operativo",
      responsibleUserId: userId,
      branchId,
    },
  })
  await postCashMovement(prisma, {
    idempotencyKey: `expense:${expense.id}:v${amount}`,
    type: "expense",
    direction: "OUT",
    amount,
    paymentMethod: "efectivo",
    cashRecordId,
    branchId,
    userId,
    referenceType: "expense",
    referenceId: expense.id,
  })
  return expense
}

async function seedPurchase(cashRecordId: string, total: number) {
  const supplier = await prisma.supplier.create({ data: { name: "Proveedor Ops", phone: "0000" } })
  const purchase = await prisma.purchase.create({
    data: {
      date: new Date(),
      supplierId: supplier.id,
      buyerUserId: userId,
      subtotal: total,
      tax: 0,
      total,
      status: "recibida",
      branchId,
      paymentMethod: "efectivo",
    },
  })
  await postCashMovement(prisma, {
    idempotencyKey: `purchase:${purchase.id}:v${total}`,
    type: "purchase",
    direction: "OUT",
    amount: total,
    paymentMethod: "efectivo",
    cashRecordId,
    branchId,
    userId,
    referenceType: "purchase",
    referenceId: purchase.id,
  })
  return purchase
}





describe("Cash ledger — operaciones de edición, anulación y reintentos", () => {
  beforeAll(async () => {
    await truncateAllTables(prisma)
  })

  beforeEach(async () => {
    await truncateAllTables(prisma)
    await seedBaseData()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })



  describe("Edición de venta", () => {
    it("reemplaza movimientos IN al editar el monto de una venta", async () => {
      const cashRecord = await createOpenCashRecord(500)
      const sale = await seedSale(cashRecord.id, 100, "efectivo")


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "sale", sale.id, [
          {
            idempotencyKey: `sale:${sale.id}:efectivo`,
            type: "sale",
            direction: "IN",
            amount: 150,
            paymentMethod: "efectivo",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
            metadata: { updated: true },
          },
        ])
      })

      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: sale.id },
        orderBy: { createdAt: "asc" },
      })


      const posted = movements.filter((m) => m.status === "posted")
      const reversed = movements.filter((m) => m.status === "reversed")

      expect(posted).toHaveLength(1)
      expect(Number(posted[0].amount)).toBe(150)
      expect(reversed).toHaveLength(1)
      expect(Number(reversed[0].amount)).toBe(100)
    })

    it("cambia método de pago de efectivo a QR y el ledger refleja la reclasificación", async () => {
      const cashRecord = await createOpenCashRecord(500)
      const sale = await seedSale(cashRecord.id, 200, "efectivo")


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "sale", sale.id, [
          {
            idempotencyKey: `sale:${sale.id}:qr`,
            type: "sale",
            direction: "IN",
            amount: 200,
            paymentMethod: "qr",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
            metadata: { reclassified: true },
          },
        ])
      })

      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: sale.id },
      })

      const posted = movements.filter((m) => m.status === "posted")
      const reversed = movements.filter((m) => m.status === "reversed")

      expect(posted).toHaveLength(1)
      expect(posted[0].paymentMethod).toBe("qr")
      expect(reversed).toHaveLength(1)
      expect(reversed[0].paymentMethod).toBe("efectivo")


      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.qrIncome).toBe(200)
      expect(ledger.cashIncome).toBe(0)
      expect(ledger.expectedBalance).toBe(700)
    })

    it("edita una venta con pagos mixtos y el ledger refleja ambos métodos", async () => {
      const cashRecord = await createOpenCashRecord(500)
      const sale = await seedSale(cashRecord.id, 300, "mixto")


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "sale", sale.id, [
          {
            idempotencyKey: `sale:${sale.id}:efectivo:v2`,
            type: "sale",
            direction: "IN",
            amount: 180,
            paymentMethod: "efectivo",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
          },
          {
            idempotencyKey: `sale:${sale.id}:qr:v2`,
            type: "sale",
            direction: "IN",
            amount: 120,
            paymentMethod: "qr",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
          },
        ])
      })

      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.cashIncome).toBe(180)
      expect(ledger.qrIncome).toBe(120)
      expect(ledger.totalIncome).toBe(300)
      expect(ledger.expectedBalance).toBe(800)
    })
  })



  describe("Anulación de venta", () => {
    it("revierte el movimiento IN al anular una venta", async () => {
      const cashRecord = await createOpenCashRecord(500)
      const sale = await seedSale(cashRecord.id, 150, "efectivo")


      let ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalIncome).toBe(150)
      expect(ledger.expectedBalance).toBe(650)


      await reverseCashMovements(prisma, "sale", sale.id)


      ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalIncome).toBe(0)
      expect(ledger.expectedBalance).toBe(500)


      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: sale.id },
      })
      expect(movements).toHaveLength(1)
      expect(movements[0].status).toBe("reversed")
    })

    it("anular una venta QR revierte correctamente sin afectar otras ventas", async () => {
      const cashRecord = await createOpenCashRecord(500)
      await seedSale(cashRecord.id, 100, "efectivo")
      const sale2 = await seedSale(cashRecord.id, 200, "qr")
      await seedSale(cashRecord.id, 50, "tarjeta")


      await reverseCashMovements(prisma, "sale", sale2.id)

      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.cashIncome).toBe(100)
      expect(ledger.qrIncome).toBe(0)
      expect(ledger.cardIncome).toBe(50)
      expect(ledger.totalIncome).toBe(150)
      expect(ledger.expectedBalance).toBe(650)
    })

    it("anular una venta ya anulada es idempotente (no falla)", async () => {
      const cashRecord = await createOpenCashRecord(500)
      const sale = await seedSale(cashRecord.id, 100, "efectivo")


      await reverseCashMovements(prisma, "sale", sale.id)
      await reverseCashMovements(prisma, "sale", sale.id)

      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalIncome).toBe(0)
      expect(ledger.expectedBalance).toBe(500)
    })
  })



  describe("Reintento de venta (idempotencia)", () => {
    it("reintentar publicar una venta con la misma idempotencyKey no duplica movimientos", async () => {
      const cashRecord = await createOpenCashRecord(500)

      const sale = await prisma.sale.create({
        data: {
          date: new Date(),
          clientName: "Cliente Retry",
          sellerUserId: userId,
          subtotal: 100,
          tax: 0,
          discount: 0,
          total: 100,
          paymentMethod: "efectivo",
          branchId,
          status: "completada",
          cashRecordId: cashRecord.id,
        },
      })

      const input = {
        idempotencyKey: `sale:${sale.id}:efectivo`,
        type: "sale",
        direction: "IN" as const,
        amount: 100,
        paymentMethod: "efectivo",
        cashRecordId: cashRecord.id,
        branchId,
        userId,
        referenceType: "sale",
        referenceId: sale.id,
      }


      const result1 = await postCashMovement(prisma, input)
      expect(result1).toBe(true)


      const result2 = await postCashMovement(prisma, input)
      expect(result2).toBe(false)


      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: sale.id },
      })
      expect(movements).toHaveLength(1)
      expect(movements[0].status).toBe("posted")


      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalIncome).toBe(100)
      expect(ledger.expectedBalance).toBe(600)
    })

    it("reintentar publicar 3 veces la misma venta sigue generando 1 solo movimiento", async () => {
      const cashRecord = await createOpenCashRecord(500)

      const sale = await prisma.sale.create({
        data: {
          date: new Date(),
          clientName: "Cliente Triple",
          sellerUserId: userId,
          subtotal: 200,
          tax: 0,
          discount: 0,
          total: 200,
          paymentMethod: "qr",
          branchId,
          status: "completada",
          cashRecordId: cashRecord.id,
        },
      })

      const input = {
        idempotencyKey: `sale:${sale.id}:qr`,
        type: "sale",
        direction: "IN" as const,
        amount: 200,
        paymentMethod: "qr",
        cashRecordId: cashRecord.id,
        branchId,
        userId,
        referenceType: "sale",
        referenceId: sale.id,
      }

      await postCashMovement(prisma, input)
      await postCashMovement(prisma, input)
      await postCashMovement(prisma, input)

      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: sale.id },
      })
      expect(movements).toHaveLength(1)

      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.qrIncome).toBe(200)
      expect(ledger.expectedBalance).toBe(700)
    })
  })



  describe("Edición y anulación de gasto", () => {
    it("editar el monto de un gasto revierte el movimiento OUT y crea uno nuevo", async () => {
      const cashRecord = await createOpenCashRecord(500)
      const expense = await seedExpense(cashRecord.id, 50)


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "expense", expense.id, [
          {
            idempotencyKey: `expense:${expense.id}:v75`,
            type: "expense",
            direction: "OUT",
            amount: 75,
            paymentMethod: "efectivo",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
          },
        ])
      })

      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: expense.id },
      })

      const posted = movements.filter((m) => m.status === "posted")
      const reversed = movements.filter((m) => m.status === "reversed")

      expect(posted).toHaveLength(1)
      expect(Number(posted[0].amount)).toBe(75)
      expect(reversed).toHaveLength(1)
      expect(Number(reversed[0].amount)).toBe(50)


      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalOutgoing).toBe(75)
      expect(ledger.expectedBalance).toBe(425)
    })

    it("anular un gasto revierte su movimiento OUT", async () => {
      const cashRecord = await createOpenCashRecord(500)
      const expense = await seedExpense(cashRecord.id, 80)

      let ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalOutgoing).toBe(80)


      await replaceCashMovements(prisma, "expense", expense.id, [])

      ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalOutgoing).toBe(0)
      expect(ledger.expectedBalance).toBe(500)
    })

    it("reintento de gasto con misma idempotencyKey no duplica", async () => {
      const cashRecord = await createOpenCashRecord(500)

      const expense = await prisma.expense.create({
        data: {
          date: new Date(),
          description: "Gasto retry",
          amount: 30,
          category: "Operativo",
          responsibleUserId: userId,
          branchId,
        },
      })

      const input = {
        idempotencyKey: `expense:${expense.id}:v30`,
        type: "expense",
        direction: "OUT" as const,
        amount: 30,
        paymentMethod: "efectivo",
        cashRecordId: cashRecord.id,
        branchId,
        userId,
        referenceType: "expense",
        referenceId: expense.id,
      }

      await postCashMovement(prisma, input)
      await postCashMovement(prisma, input)

      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: expense.id },
      })
      expect(movements).toHaveLength(1)

      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalOutgoing).toBe(30)
      expect(ledger.expectedBalance).toBe(470)
    })
  })



  describe("Edición y anulación de compra", () => {
    it("editar el monto de una compra revierte y recrea el movimiento OUT", async () => {
      const cashRecord = await createOpenCashRecord(500)
      const purchase = await seedPurchase(cashRecord.id, 200)


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "purchase", purchase.id, [
          {
            idempotencyKey: `purchase:${purchase.id}:v250`,
            type: "purchase",
            direction: "OUT",
            amount: 250,
            paymentMethod: "efectivo",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
          },
        ])
      })

      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalOutgoing).toBe(250)
      expect(ledger.expectedBalance).toBe(250)


      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: purchase.id },
      })
      const posted = movements.filter((m) => m.status === "posted")
      const reversed = movements.filter((m) => m.status === "reversed")
      expect(posted).toHaveLength(1)
      expect(reversed).toHaveLength(1)
    })

    it("anular una compra revierte su movimiento OUT", async () => {
      const cashRecord = await createOpenCashRecord(500)
      const purchase = await seedPurchase(cashRecord.id, 150)

      let ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalOutgoing).toBe(150)

      await replaceCashMovements(prisma, "purchase", purchase.id, [])

      ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalOutgoing).toBe(0)
      expect(ledger.expectedBalance).toBe(500)
    })
  })



  describe("Escenario completo: edición + anulación + reintento", () => {
    it("editar una venta, luego anularla, y verificar que el ledger queda correcto", async () => {
      const cashRecord = await createOpenCashRecord(1000)


      const sale = await seedSale(cashRecord.id, 200, "efectivo")
      let ledger = await readLedger(cashRecord.id, 1000)
      expect(ledger.expectedBalance).toBe(1200)


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "sale", sale.id, [
          {
            idempotencyKey: `sale:${sale.id}:efectivo`,
            type: "sale",
            direction: "IN",
            amount: 300,
            paymentMethod: "efectivo",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
          },
        ])
      })
      ledger = await readLedger(cashRecord.id, 1000)
      expect(ledger.expectedBalance).toBe(1300)


      await reverseCashMovements(prisma, "sale", sale.id)
      ledger = await readLedger(cashRecord.id, 1000)
      expect(ledger.expectedBalance).toBe(1000)






      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: sale.id },
      })

      expect(movements.filter((m) => m.status === "posted")).toHaveLength(0)
      expect(movements.filter((m) => m.status === "reversed").length).toBeGreaterThanOrEqual(1)
    })

    it("escenario mixto: ventas + gastos + compras, con ediciones y anulaciones", async () => {
      const cashRecord = await createOpenCashRecord(1000)


      const sale1 = await seedSale(cashRecord.id, 500, "efectivo")
      const sale2 = await seedSale(cashRecord.id, 200, "qr")
      const expense = await seedExpense(cashRecord.id, 100)
      await seedPurchase(cashRecord.id, 150)

      let ledger = await readLedger(cashRecord.id, 1000)

      expect(ledger.expectedBalance).toBe(1450)
      expect(ledger.cashIncome).toBe(500)
      expect(ledger.qrIncome).toBe(200)
      expect(ledger.totalOutgoing).toBe(250)


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "sale", sale1.id, [
          {
            idempotencyKey: `sale:${sale1.id}:efectivo`,
            type: "sale",
            direction: "IN",
            amount: 600,
            paymentMethod: "efectivo",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
          },
        ])
      })


      await reverseCashMovements(prisma, "sale", sale2.id)


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "expense", expense.id, [
          {
            idempotencyKey: `expense:${expense.id}:v50`,
            type: "expense",
            direction: "OUT",
            amount: 50,
            paymentMethod: "efectivo",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
          },
        ])
      })

      ledger = await readLedger(cashRecord.id, 1000)

      expect(ledger.expectedBalance).toBe(1400)
      expect(ledger.cashIncome).toBe(600)
      expect(ledger.qrIncome).toBe(0)
      expect(ledger.totalOutgoing).toBe(200)
    })
  })



  describe("Integridad del ledger", () => {
    it("summarizeCashMovements ignora movimientos reversed, voided y negativos", async () => {
      const summary = summarizeCashMovements(100, [
        { direction: "IN", amount: 50, paymentMethod: "efectivo", status: "posted" },
        { direction: "IN", amount: 30, paymentMethod: "qr", status: "reversed" },
        { direction: "OUT", amount: 20, paymentMethod: "efectivo", status: "posted" },
        { direction: "IN", amount: 10, paymentMethod: "tarjeta", status: "voided" },
        { direction: "IN", amount: -5, paymentMethod: "efectivo", status: "posted" },
        { direction: "IN", amount: 40, paymentMethod: "transferencia" },
      ])

      expect(summary.totalIncome).toBe(90)
      expect(summary.totalOutgoing).toBe(20)
      expect(summary.expectedBalance).toBe(170)
      expect(summary.cashIncome).toBe(50)
      expect(summary.qrIncome).toBe(0)
      expect(summary.cardIncome).toBe(0)
      expect(summary.transferIncome).toBe(40)
    })

    it("múltiples ediciones dejan solo el movimiento posted más reciente", async () => {
      const cashRecord = await createOpenCashRecord(500)

      const sale = await prisma.sale.create({
        data: {
          date: new Date(),
          clientName: "Cliente Multi-Edit",
          sellerUserId: userId,
          subtotal: 100,
          tax: 0,
          discount: 0,
          total: 100,
          paymentMethod: "efectivo",
          branchId,
          status: "completada",
          cashRecordId: cashRecord.id,
        },
      })


      await postCashMovement(prisma, {
        idempotencyKey: `sale:${sale.id}:efectivo`,
        type: "sale",
        direction: "IN",
        amount: 100,
        paymentMethod: "efectivo",
        cashRecordId: cashRecord.id,
        branchId,
        userId,
        referenceType: "sale",
        referenceId: sale.id,
      })


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "sale", sale.id, [
          {
            idempotencyKey: `sale:${sale.id}:efectivo`,
            type: "sale",
            direction: "IN",
            amount: 150,
            paymentMethod: "efectivo",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
          },
        ])
      })


      await prisma.$transaction(async (tx) => {
        await replaceCashMovements(tx, "sale", sale.id, [
          {
            idempotencyKey: `sale:${sale.id}:efectivo`,
            type: "sale",
            direction: "IN",
            amount: 200,
            paymentMethod: "efectivo",
            cashRecordId: cashRecord.id,
            branchId,
            userId,
          },
        ])
      })

      const movements = await prisma.cashMovement.findMany({
        where: { cashRecordId: cashRecord.id, referenceId: sale.id },
      })

      const posted = movements.filter((m) => m.status === "posted")
      const reversed = movements.filter((m) => m.status === "reversed")



      expect(posted).toHaveLength(1)
      expect(Number(posted[0].amount)).toBe(200)
      expect(reversed).toHaveLength(1)
      expect(Number(reversed[0].amount)).toBe(100)


      const ledger = await readLedger(cashRecord.id, 500)
      expect(ledger.totalIncome).toBe(200)
      expect(ledger.expectedBalance).toBe(700)
    })
  })
})
