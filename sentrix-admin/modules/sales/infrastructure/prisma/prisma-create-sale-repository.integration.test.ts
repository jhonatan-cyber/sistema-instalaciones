import { config as loadEnv } from "dotenv"
import { resolve } from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { PrismaClient } from "@prisma/client"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { PrismaCreateSaleRepository } from "./prisma-create-sale-repository"
import { buildTestDatabaseUrl, truncateAllTables } from "@/test/integration-db"

// ---------------------------------------------------------------------------
// Test de integración REAL contra PostgreSQL.
//
// Requisitos:
//   - PostgreSQL local accesible desde DATABASE_URL (.env)
//   - Ejecutar con: bun run test:integration
//
// El globalSetup (test/integration-global-setup.ts) recrea la base aislada
// `somme_test` y aplica las migraciones de Prisma antes de correr este archivo.
// Cada test arranca con tablas vacías (truncateAllTables + seed en beforeEach).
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
let sellerUserId: string
let installerUserId: string
let productId: string

async function seedBaseData() {
  const role = await prisma.role.create({ data: { name: "admin" } })
  const branch = await prisma.branch.create({
    data: { name: "Sucursal Test" },
  });

  const seller = await prisma.user.create({
    data: {
      ci: "1234567",
      firstName: "Juan",
      lastName: "Vendedor",
      email: "seller@test.local",
      password: "hash-no-usado-en-tests",
      status: "active",
      roleId: role.id,
      branchId: branch.id,
    },
  })

  const installer = await prisma.user.create({
    data: {
      ci: "7654321",
      firstName: "Pedro",
      lastName: "Instalador",
      email: "installer@test.local",
      password: "hash-no-usado-en-tests",
      status: "active",
      roleId: role.id,
      branchId: branch.id,
    },
  })

  const category = await prisma.category.create({
    data: { name: "Categoría Test" },
  })

  const product = await prisma.product.create({
    data: {
      branchId: branch.id,
      code: "PROD-001",
      name: "Producto Test",
      categoryId: category.id,
      purchasePrice: 5,
      salePrice: 10,
      stock: 5,
      minimumStock: 0,
      unit: "unidad",
      active: true,
    },
  });

  branchId = branch.id
  sellerUserId = seller.id
  installerUserId = installer.id
  productId = product.id
}

async function openCashRecord(openingBalance = 100) {
  return prisma.cashRecord.create({
    data: {
      date: new Date("2026-04-24T10:00:00.000Z"),
      openingBalance,
      cashIncome: 0,
      cashExpenses: 0,
      closingBalance: openingBalance,
      userId: sellerUserId,
      branchId,
      status: "open",
    },
  })
}

function baseSaleInput() {
  return {
    date: "2026-04-24",
    clientId: null as string | null,
    clientName: "Juan Perez",
    sellerUserId,
    items: [{ productId, quantity: 2, price: 10 }],
    subtotal: 20,
    tax: 0,
    discount: 0,
    total: 20,
    paymentMethod: "efectivo",
    branchId,
  }
}

describe("PrismaCreateSaleRepository (integración real con PostgreSQL)", () => {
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

  it("rechaza stock insuficiente y revierte venta y caja", async () => {
    await openCashRecord()
    const repository = new PrismaCreateSaleRepository(prisma)
    await expect(
      repository.create({
        ...baseSaleInput(),
        items: [{ productId, quantity: 6, price: 10 }],
        subtotal: 60,
        total: 60,
      }),
    ).rejects.toThrow(/Stock insuficiente/);
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: productId } }))
        .stock,
    ).toBe(5);
    expect(await prisma.sale.count()).toBe(0)
    expect(await prisma.cashMovement.count()).toBe(0);
  });

  it("no permite eludir el stock repitiendo productos", async () => {
    await openCashRecord()
    const repository = new PrismaCreateSaleRepository(prisma)
    await expect(
      repository.create({
        ...baseSaleInput(),
        items: [
          { productId, quantity: 3, price: 10 },
          { productId, quantity: 3, price: 10 },
        ],
        subtotal: 60,
        total: 60,
      }),
    ).rejects.toThrow(/Stock insuficiente/);
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: productId } }))
        .stock,
    ).toBe(5);
    expect(await prisma.sale.count()).toBe(0)
  });

  it("rechaza un producto de otra sucursal", async () => {
    await openCashRecord()
    const other = await prisma.branch.create({
      data: { name: "Otra sucursal" },
    });
    await prisma.product.update({
      where: { id: productId },
      data: { branchId: other.id },
    });
    await expect(
      new PrismaCreateSaleRepository(prisma).create(baseSaleInput()),
    ).rejects.toThrow(/sucursal/);
    expect(await prisma.sale.count()).toBe(0)
  });

  it("rechaza totales manipulados y pagos insuficientes", async () => {
    await openCashRecord()
    const repository = new PrismaCreateSaleRepository(prisma)
    await expect(
      repository.create({ ...baseSaleInput(), subtotal: 1, total: 1 }),
    ).rejects.toThrow(/Subtotal/);
    await expect(
      repository.create({
        ...baseSaleInput(),
        payments: [{ method: "efectivo", amount: 0.01 }],
      }),
    ).rejects.toThrow(/pagos/);
    expect(await prisma.sale.count()).toBe(0)
    expect(await prisma.cashMovement.count()).toBe(0);
  });

  it("solo completa una de dos ventas simultáneas que exceden el stock", async () => {
    await openCashRecord()
    const input = {
      ...baseSaleInput(),
      items: [{ productId, quantity: 4, price: 10 }],
      subtotal: 40,
      total: 40,
    };
    const repository = new PrismaCreateSaleRepository(prisma)
    const results = await Promise.allSettled([
      repository.create(input),
      repository.create(input),
    ]);
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    expect(
      results.filter((result) => result.status === "rejected"),
    ).toHaveLength(1);
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: productId } }))
        .stock,
    ).toBe(1);
    expect(await prisma.sale.count()).toBe(1);
    expect(
      Number((await prisma.cashRecord.findFirstOrThrow()).cashIncome),
    ).toBe(40);
  });

  it("rechaza productos inactivos sin descontar stock", async () => {
    await openCashRecord()
    await prisma.product.update({
      where: { id: productId },
      data: { active: false },
    });
    await expect(
      new PrismaCreateSaleRepository(prisma).create(baseSaleInput()),
    ).rejects.toThrow(/activo/);
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: productId } }))
        .stock,
    ).toBe(5);
  });

  it("crea la venta, descuenta stock y registra el ingreso en la caja abierta", async () => {
    await openCashRecord()

    const repository = new PrismaCreateSaleRepository(prisma)
    const sale = await repository.create(baseSaleInput())

    // Venta persistida con sus totales
    expect(sale.id).toBeTruthy()
    expect(sale.status).toBe("completada")
    expect(sale.installationStatus).toBe("sin_instalacion")
    expect(Number(sale.total)).toBe(20)
    expect(sale.cashRecordId).toBeTruthy()

    // Ítems de venta
    const items = await prisma.saleItem.findMany({
      where: { saleId: sale.id },
    });
    expect(items).toHaveLength(1)
    expect(items[0].quantity).toBe(2)
    expect(Number(items[0].price)).toBe(10)
    expect(Number(items[0].subtotal)).toBe(20)

    // Stock descontado: 5 - 2 = 3
    const product = await prisma.product.findUniqueOrThrow({
      where: { id: productId },
    })
    expect(product.stock).toBe(3)

    // Caja actualizada: cashIncome +20, closingBalance 100 -> 120
    const cashRecord = await prisma.cashRecord.findFirstOrThrow({
      where: { branchId, status: "open" },
    })
    expect(Number(cashRecord.cashIncome)).toBe(20)
    expect(Number(cashRecord.closingBalance)).toBe(120)

    const metadata = cashRecord.metadata as {
      paymentMethods?: Record<string, { total: number; count: number }>
    }
    expect(metadata.paymentMethods?.["efectivo"]?.total).toBe(20)
    expect(metadata.paymentMethods?.["efectivo"]?.count).toBe(1)
  });

  it("registra pagos divididos por método en la venta y en la caja", async () => {
    await openCashRecord()

    const repository = new PrismaCreateSaleRepository(prisma)
    const sale = await repository.create({
      ...baseSaleInput(),
      total: 20,
      payments: [
        { method: "efectivo", amount: 5 },
        { method: "qr", amount: 15 },
      ],
    })

    // paymentMethod resumido + payments persistidos en la venta
    const persistedSale = await prisma.sale.findUniqueOrThrow({
      where: { id: sale.id },
    })
    expect(persistedSale.paymentMethod).toBe("mixto")
    expect(persistedSale.payments).toEqual([
      { method: "efectivo", amount: 5 },
      { method: "qr", amount: 15 },
    ])

    // Caja: cada método recibe SOLO su monto
    const cashRecord = await prisma.cashRecord.findFirstOrThrow({
      where: { branchId, status: "open" },
    })
    expect(Number(cashRecord.cashIncome)).toBe(5)
    expect(Number(cashRecord.qrIncome)).toBe(15)
    expect(Number(cashRecord.closingBalance)).toBe(120)

    const metadata = cashRecord.metadata as {
      paymentMethods?: Record<
        string,
        { total: number; count: number; sales: Array<{ saleId: string; amount: number }> }
      >
    }
    expect(metadata.paymentMethods?.["efectivo"]?.total).toBe(5)
    expect(metadata.paymentMethods?.["qr"]?.total).toBe(15)
    expect(metadata.paymentMethods?.["qr"]?.sales[0]).toMatchObject({
      saleId: sale.id,
      amount: 15,
    })
  })

  it("rechaza la venta sin caja abierta y no persiste nada", async () => {
    const repository = new PrismaCreateSaleRepository(prisma)

    await expect(repository.create(baseSaleInput())).rejects.toThrow(
      new CashDomainError(
        "No se puede realizar la venta. No hay una caja abierta para esta sucursal.",
      ),
    )

    expect(await prisma.sale.count()).toBe(0)
    const product = await prisma.product.findUniqueOrThrow({
      where: { id: productId },
    })
    expect(product.stock).toBe(5)
  })

  it("convierte la cotización y crea la instalación cuando hay instalador asignado", async () => {
    await openCashRecord()

    const quotation = await prisma.quotation.create({
      data: {
        date: new Date("2026-04-24T10:00:00.000Z"),
        clientName: "Juan Perez",
        sellerUserId,
        subtotal: 20,
        tax: 0,
        discount: 0,
        shippingCost: 0,
        installationCost: 50,
        total: 70,
        validUntil: new Date("2026-05-24T10:00:00.000Z"),
        status: "activa",
      },
    })

    const repository = new PrismaCreateSaleRepository(prisma)
    const sale = await repository.create({
      ...baseSaleInput(),
      quotationId: quotation.id,
      installerId: installerUserId,
      installerCommission: 15,
      installationScheduledAt: "2026-04-25T10:00:00.000Z",
      installationCost: 50,
    })

    // Cotización convertida
    const converted = await prisma.quotation.findUniqueOrThrow({
      where: { id: quotation.id },
    })
    expect(converted.status).toBe("convertida")
    expect(converted.convertedToSaleId).toBe(sale.id)

    // La venta devuelta conserva el estado inicial; en la DB debe quedar
    // marcada como instalación programada tras createInstallationIfNeeded.
    expect(sale.installationStatus).toBe("pendiente")
    expect(sale.installerId).toBe(installerUserId)

    const persistedSale = await prisma.sale.findUniqueOrThrow({
      where: { id: sale.id },
    })
    expect(persistedSale.installationStatus).toBe("programada")

    // Instalación persistida con su instalador
    const installation = await prisma.installation.findFirstOrThrow({
      where: { saleId: sale.id },
    })
    expect(installation.status).toBe("pendiente")
    expect(Number(installation.installerCommission)).toBe(15)

    const installerLink = await prisma.installationInstaller.findFirstOrThrow({
      where: { installationId: installation.id },
    })
    expect(installerLink.installerId).toBe(installerUserId)
  })
});
