import { config as loadEnv } from "dotenv"
import { resolve } from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { Prisma, PrismaClient } from "@prisma/client"
import { PrismaReportsSalesQueryRepository } from "./prisma-reports-sales-query-repository"
import { buildTestDatabaseUrl, truncateAllTables } from "@/test/integration-db"

// ---------------------------------------------------------------------------
// Test de integración REAL contra PostgreSQL para el reporte de ventas.
//
// Requisitos:
//   - PostgreSQL local accesible desde DATABASE_URL (.env)
//   - Ejecutar con: bun run test:integration
//
// El globalSetup (test/integration-global-setup.ts) recrea la base aislada
// `somme_test` y aplica las migraciones antes de correr este archivo. Cada
// test arranca con tablas vacías (truncateAllTables + seed en beforeEach).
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
let branch2Id: string
let sellerUserId: string
let productId: string

async function seedBaseData() {
  const role = await prisma.role.create({ data: { name: "admin" } })
  const branch = await prisma.branch.create({ data: { name: "Sucursal Test" } })
  const branch2 = await prisma.branch.create({ data: { name: "Sucursal Norte" } })

  const seller = await prisma.user.create({
    data: {
      ci: "1234567",
      firstName: "Juan",
      lastName: "Vendedor",
      email: "seller-report@test.local",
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
      code: "PROD-REPORT-001",
      name: "Producto Reporte",
      categoryId: category.id,
      purchasePrice: 5,
      salePrice: 10,
      stock: 10,
      minimumStock: 0,
      unit: "unidad",
      active: true,
    },
  })

  branchId = branch.id
  branch2Id = branch2.id
  sellerUserId = seller.id
  productId = product.id
}

function createSaleInput(overrides: {
  date?: Date
  total?: number
  paymentMethod?: string
  payments?: Prisma.InputJsonValue | null
  branchId?: string
}) {
  return {
    date: overrides.date ?? new Date("2026-04-24T10:00:00.000Z"),
    clientName: "Cliente Reporte",
    sellerUserId,
    subtotal: overrides.total ?? 20,
    tax: 0,
    discount: 0,
    total: overrides.total ?? 20,
    paymentMethod: overrides.paymentMethod ?? "efectivo",
    payments: overrides.payments ?? Prisma.DbNull,
    branchId: overrides.branchId ?? branchId,
    status: "completada",
  }
}

describe("PrismaReportsSalesQueryRepository (integración real con PostgreSQL)", () => {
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

  it("reparte las ventas con pago dividido entre sus métodos en el reporte", async () => {
    // Venta con pago dividido: 40 total (25 efectivo + 15 QR)
    const splitSale = await prisma.sale.create({
      data: createSaleInput({
        total: 40,
        paymentMethod: "mixto",
        payments: [
          { method: "efectivo", amount: 25 },
          { method: "qr", amount: 15 },
        ] as unknown as Prisma.InputJsonValue,
      }),
    })
    // Venta legacy de pago único: 60 en efectivo
    await prisma.sale.create({
      data: createSaleInput({ total: 60, paymentMethod: "efectivo" }),
    })
    // Ítems para que el reporte calcule inversión/ganancia
    await prisma.saleItem.createMany({
      data: [
        {
          saleId: splitSale.id,
          productId,
          quantity: 4,
          price: 10,
          subtotal: 40,
        },
      ],
    })

    const repository = new PrismaReportsSalesQueryRepository(prisma)
    const report = await repository.getReport({
      startDate: "2026-04-24",
      endDate: "2026-04-24",
      branchId,
    })

    // Total y ventas por método SIN bucket "mixto"
    expect(report.totalSales).toBe(100)
    expect(report.salesByPaymentMethod).toEqual([
      { method: "efectivo", total: 85, count: 2, percentage: 85 },
      { method: "qr", total: 15, count: 1, percentage: 15 },
    ])

    // El listado expone los payments por venta para el desglose en la UI/PDF
    const splitRow = report.salesList.find((sale) => sale.id === splitSale.id.slice(-8).toUpperCase())
    expect(splitRow).toBeDefined()
    expect(splitRow!.paymentMethod).toBe("mixto")
    expect(splitRow!.payments).toEqual([
      { method: "efectivo", amount: 25 },
      { method: "qr", amount: 15 },
    ])
  })

  it("no contamina el reporte con ventas canceladas", async () => {
    await prisma.sale.create({
      data: createSaleInput({
        total: 100,
        paymentMethod: "mixto",
        payments: [
          { method: "efectivo", amount: 50 },
          { method: "qr", amount: 50 },
        ] as unknown as Prisma.InputJsonValue,
      }),
    })
    await prisma.sale.create({
      data: {
        ...createSaleInput({ total: 30, paymentMethod: "efectivo" }),
        status: "cancelada",
      },
    })

    const repository = new PrismaReportsSalesQueryRepository(prisma)
    const report = await repository.getReport({
      startDate: "2026-04-24",
      endDate: "2026-04-24",
      branchId,
    })

    expect(report.totalSales).toBe(100)
    expect(report.cancelledSales).toBe(1)
    expect(report.salesByPaymentMethod).toEqual([
      { method: "efectivo", total: 50, count: 1, percentage: 50 },
      { method: "qr", total: 50, count: 1, percentage: 50 },
    ])
  })

  it("desglosa las ventas por sucursal cuando el reporte cubre todas", async () => {
    // Sucursal Test: 100 + 60 = 160 en 2 ventas
    await prisma.sale.create({
      data: createSaleInput({ total: 100, paymentMethod: "efectivo" }),
    })
    await prisma.sale.create({
      data: createSaleInput({ total: 60, paymentMethod: "qr" }),
    })
    // Sucursal Norte: 40 en 1 venta completada + 30 cancelada (no cuenta)
    await prisma.sale.create({
      data: createSaleInput({ total: 40, paymentMethod: "efectivo", branchId: branch2Id }),
    })
    await prisma.sale.create({
      data: {
        ...createSaleInput({ total: 30, paymentMethod: "tarjeta", branchId: branch2Id }),
        status: "cancelada",
      },
    })

    const repository = new PrismaReportsSalesQueryRepository(prisma)
    const report = await repository.getReport({
      startDate: "2026-04-24",
      endDate: "2026-04-24",
      branchId: null,
    })

    // Total global: 100 + 60 + 40 = 200 (sin la cancelada)
    expect(report.totalSales).toBe(200)
    expect(report.cancelledSales).toBe(1)
    // Desglose por sucursal con monto y transacciones
    expect(report.salesByBranch).toEqual([
      { branch: "Sucursal Test", total: 160, count: 2 },
      { branch: "Sucursal Norte", total: 40, count: 1 },
    ])
    // El listado expone el nombre de la sucursal en cada fila
    expect(report.salesList.map((sale) => sale.branch)).toEqual([
      "Sucursal Test",
      "Sucursal Test",
      "Sucursal Norte",
    ])
  })

  it("filtra por sucursal y no incluye el desglose de otras sucursales", async () => {
    await prisma.sale.create({
      data: createSaleInput({ total: 100, paymentMethod: "efectivo" }),
    })
    await prisma.sale.create({
      data: createSaleInput({ total: 40, paymentMethod: "qr", branchId: branch2Id }),
    })

    const repository = new PrismaReportsSalesQueryRepository(prisma)
    const report = await repository.getReport({
      startDate: "2026-04-24",
      endDate: "2026-04-24",
      branchId,
    })

    expect(report.totalSales).toBe(100)
    // Con sucursal específica no hay desglose (la UI muestra esa sucursal sola)
    expect(report.salesByBranch).toEqual([])
    expect(report.salesList.map((sale) => sale.branch)).toEqual(["Sucursal Test"])
  })
})
