import { config as loadEnv } from "dotenv"
import { resolve } from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { Prisma, PrismaClient } from "@prisma/client"
import { PrismaDashboardChartsQueryRepository } from "./prisma-dashboard-charts-query-repository"
import { buildTestDatabaseUrl, truncateAllTables } from "@/test/integration-db"

// ---------------------------------------------------------------------------
// Test de integración REAL contra PostgreSQL para los charts del dashboard.
//
// Requisitos:
//   - PostgreSQL local accesible desde DATABASE_URL (.env)
//   - Ejecutar con: pnpm test:integration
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
let sellerUserId: string
let productId: string

async function seedBaseData() {
  const role = await prisma.role.create({ data: { name: "admin" } })
  const branch = await prisma.branch.create({ data: { name: "Sucursal Test" } })

  const seller = await prisma.user.create({
    data: {
      ci: "1234567",
      firstName: "Juan",
      lastName: "Vendedor",
      email: "seller-charts@test.local",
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
      code: "PROD-CHARTS-001",
      name: "Producto Charts",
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
  sellerUserId = seller.id
  productId = product.id
}

function createSaleInput(overrides: {
  date?: Date
  total?: number
  paymentMethod?: string
  payments?: Prisma.InputJsonValue | null
  status?: string
}) {
  return {
    date: overrides.date ?? new Date(),
    clientName: "Cliente Charts",
    sellerUserId,
    subtotal: overrides.total ?? 20,
    tax: 0,
    discount: 0,
    total: overrides.total ?? 20,
    paymentMethod: overrides.paymentMethod ?? "efectivo",
    payments: overrides.payments ?? Prisma.DbNull,
    branchId,
    status: overrides.status ?? "completada",
  }
}

describe("PrismaDashboardChartsQueryRepository (integración real con PostgreSQL)", () => {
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

  it("cuenta transacciones y montos por método sin bucket mixto", async () => {
    const today = new Date()
    // Venta con pago dividido: 40 total (25 efectivo + 15 QR)
    await prisma.sale.create({
      data: createSaleInput({
        date: today,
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
      data: createSaleInput({ date: today, total: 60, paymentMethod: "efectivo" }),
    })
    // Venta cancelada: NO debe contar
    await prisma.sale.create({
      data: createSaleInput({
        date: today,
        total: 999,
        paymentMethod: "tarjeta",
        status: "cancelada",
      }),
    })

    const repository = new PrismaDashboardChartsQueryRepository(prisma)
    const charts = await repository.getCharts({ period: "7days" })

    // efectivo: 25 (mixta) + 60 (única) = 85 en 2 transacciones
    // qr: 15 en 1 transacción — sin bucket "mixto" ni "tarjeta" (cancelada)
    expect(charts.paymentMethods).toEqual([
      { method: "efectivo", count: 2, total: 85 },
      { method: "qr", count: 1, total: 15 },
    ])
  })

  it("responde con year y agrupa ventas por día", async () => {
    const now = new Date()
    await prisma.sale.create({
      data: createSaleInput({
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
        total: 100,
        paymentMethod: "efectivo",
      }),
    })

    const repository = new PrismaDashboardChartsQueryRepository(prisma)
    const charts = await repository.getCharts({ period: "year" })

    // La venta de hoy cae dentro del rango de 1 año y se agrupa por día
    expect(charts.salesByDay.some((day) => day.total === 100)).toBe(true)
    expect(charts.paymentMethods).toEqual([
      { method: "efectivo", count: 1, total: 100 },
    ])
  })
})
