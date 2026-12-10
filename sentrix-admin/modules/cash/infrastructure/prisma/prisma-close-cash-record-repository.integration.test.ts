import { config as loadEnv } from "dotenv"
import { resolve } from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { PrismaClient } from "@prisma/client"
import { PrismaCloseCashRecordRepository } from "./prisma-close-cash-record-repository"
import { buildTestDatabaseUrl, truncateAllTables } from "@/test/integration-db"
import { postCashMovement } from "./cash-movement"

// ---------------------------------------------------------------------------
// Test de integración REAL contra PostgreSQL del cierre de caja cuando la caja
// tiene movimientos publicados en el event ledger (CashMovement).
//
// Requisitos:
//   - PostgreSQL local accesible desde DATABASE_URL (.env)
//   - Ejecutar con: bun run test:integration
//
// El globalSetup (test/integration-global-setup.ts) recrea la base aislada
// `somme_test` y aplica las migraciones antes de correr este archivo.
// ---------------------------------------------------------------------------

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
  const branch = await prisma.branch.create({ data: { name: "Sucursal Cierre" } })
  const user = await prisma.user.create({
    data: {
      ci: "7654321",
      firstName: "Caja",
      lastName: "Ledger",
      email: "cashier-ledger@test.local",
      password: "hash-no-usado-en-tests",
      status: "active",
      roleId: role.id,
      branchId: branch.id,
    },
  })

  branchId = branch.id
  userId = user.id
}

async function createOpenCashRecord(overrides: { openingBalance?: number } = {}) {
  const openingBalance = overrides.openingBalance ?? 100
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

async function createSaleWithMovement(cashRecordId: string, total: number, paymentMethod: string) {
  const sale = await prisma.sale.create({
    data: {
      date: new Date(),
      clientName: "Cliente Cierre",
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

async function createExpenseWithMovement(cashRecordId: string, amount: number) {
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

async function createPurchaseWithMovement(cashRecordId: string, total: number) {
  const supplier = await prisma.supplier.create({
    data: { name: "Proveedor Cierre", phone: "0000" },
  })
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

describe("PrismaCloseCashRecordRepository (integración real con PostgreSQL)", () => {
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

  it("usa el ledger como fuente del cierre: saldo esperado y efectivo esperado", async () => {
    const cashRecord = await createOpenCashRecord({ openingBalance: 100 })
    await createSaleWithMovement(cashRecord.id, 80, "efectivo")
    await createSaleWithMovement(cashRecord.id, 20, "qr")
    await createExpenseWithMovement(cashRecord.id, 15)
    await createPurchaseWithMovement(cashRecord.id, 25)

    const repository = new PrismaCloseCashRecordRepository(prisma)
    const result = await repository.close({
      cashRecordId: cashRecord.id,
      finalCashCount: 140,
      closedByUserId: userId,
      closedByLabel: "cashier-ledger@test.local",
    })

    // opening(100) + IN(80+20) - OUT(15+25) = 160
    expect(result.reconciliation.totalIncome).toBe(100)
    expect(result.reconciliation.totalExpenses).toBe(15)
    expect(result.reconciliation.totalPurchases).toBe(25)
    expect(result.reconciliation.expectedBalance).toBe(160)
    // efectivo en caja = expectedBalance - ingresos no cash (qr 20) = 140
    expect(result.reconciliation.expectedCash).toBe(140)
    expect(result.reconciliation.cashDiscrepancy).toBe(0)
    expect(result.reconciliation.paymentTotals).toEqual({ efectivo: 80, qr: 20 })

    expect(result.cashRecord.status).toBe("closed")
    expect(Number(result.cashRecord.closingBalance)).toBe(140)
  })

  it("cae al cálculo legacy cuando la caja no tiene movimientos publicados", async () => {
    const cashRecord = await createOpenCashRecord({ openingBalance: 100 })

    // Datos legacy: venta + gasto SIN movimientos en el ledger.
    await prisma.sale.create({
      data: {
        date: new Date(),
        clientName: "Cliente Legacy",
        sellerUserId: userId,
        subtotal: 80,
        tax: 0,
        discount: 0,
        total: 80,
        paymentMethod: "efectivo",
        branchId,
        status: "completada",
        cashRecordId: cashRecord.id,
      },
    })
    await prisma.cashRecord.update({
      where: { id: cashRecord.id },
      data: {
        cashIncome: 80,
        cashExpenses: 15,
      },
    })
    await prisma.expense.create({
      data: {
        date: new Date(),
        description: "Gasto legacy",
        amount: 15,
        category: "Operativo",
        responsibleUserId: userId,
        branchId,
      },
    })

    const repository = new PrismaCloseCashRecordRepository(prisma)
    const result = await repository.close({
      cashRecordId: cashRecord.id,
      finalCashCount: 165,
      closedByUserId: userId,
      closedByLabel: "cashier-ledger@test.local",
    })

    // Sin movimientos: totalIncome sale de los campos legacy del cashRecord.
    expect(result.reconciliation.totalIncome).toBe(80)
    expect(result.reconciliation.expectedBalance).toBe(165)
    // opening(100) + cashIncome(80) - gasto(15) = 165
    expect(result.reconciliation.expectedCash).toBe(165)
  })

  it("los movimientos reversed no cuentan en el cierre", async () => {
    const cashRecord = await createOpenCashRecord({ openingBalance: 100 })
    await createSaleWithMovement(cashRecord.id, 80, "efectivo")
    await createSaleWithMovement(cashRecord.id, 20, "qr")

    // Se cancela la venta de QR: su IN pasa a reversed y deja de contar.
    await prisma.cashMovement.updateMany({
      where: {
        cashRecordId: cashRecord.id,
        type: "sale",
        status: "posted",
        direction: "IN",
        paymentMethod: "qr",
      },
      data: { status: "reversed" },
    })

    const repository = new PrismaCloseCashRecordRepository(prisma)
    const result = await repository.close({
      cashRecordId: cashRecord.id,
      finalCashCount: 180,
      closedByUserId: userId,
      closedByLabel: "cashier-ledger@test.local",
    })

    expect(result.reconciliation.totalIncome).toBe(80)
    expect(result.reconciliation.expectedBalance).toBe(180)
    expect(result.reconciliation.expectedCash).toBe(180)
    expect(result.reconciliation.paymentTotals).toEqual({ efectivo: 80 })
  })
})
