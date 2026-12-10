import { config as loadEnv } from "dotenv"
import { resolve } from "node:path"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { Prisma, PrismaClient } from "@prisma/client"
import { PrismaDashboardStatsQueryRepository } from "./prisma-dashboard-stats-query-repository"
import { buildTestDatabaseUrl, truncateAllTables } from "@/test/integration-db"

// ---------------------------------------------------------------------------
// Test de integración REAL contra PostgreSQL para los KPIs del dashboard
// (stats), incluyendo el desglose de ventas de hoy por sucursal.
//
// Requisitos:
//   - PostgreSQL local accesible desde DATABASE_URL (.env)
//   - Ejecutar con: bun run test:integration
//
// El globalSetup (test/integration-global-setup.ts) recrea la base aislada
// `somme_test` y aplica las migraciones antes de correr este archivo. Cada
// test arranca con tablas vacías (truncateAllTables + seed en beforeEach).
//
// Nota: `getNormalizedInventoryEntries` acepta un cliente Prisma inyectado
// (ver inventory-metrics.ts) — aquí pasa el de la base aislada, sin tocar la
// base de desarrollo.
// ---------------------------------------------------------------------------

loadEnv({ path: resolve(process.cwd(), ".env") })

const baseUrl = process.env.DATABASE_URL
if (!baseUrl) {
  throw new Error("[test:integration] DATABASE_URL no encontrada en .env")
}

const prisma = new PrismaClient({
  datasources: { db: { url: buildTestDatabaseUrl(baseUrl) } },
})

let branch1Id: string
let branch2Id: string
let sellerUserId: string

async function seedBaseData() {
  const role = await prisma.role.create({ data: { name: "admin" } })
  const branch1 = await prisma.branch.create({ data: { name: "Sucursal Test" } })
  const branch2 = await prisma.branch.create({ data: { name: "Sucursal Norte" } })

  const seller = await prisma.user.create({
    data: {
      ci: "1234567",
      firstName: "Juan",
      lastName: "Vendedor",
      email: "seller-stats@test.local",
      password: "hash-no-usado-en-tests",
      status: "active",
      roleId: role.id,
      branchId: branch1.id,
    },
  })

  branch1Id = branch1.id
  branch2Id = branch2.id
  sellerUserId = seller.id
}

function createSaleInput(overrides: {
  date?: Date
  total?: number
  paymentMethod?: string
  branchId?: string
  status?: string
}) {
  return {
    date: overrides.date ?? new Date(),
    clientName: "Cliente Stats",
    sellerUserId,
    subtotal: overrides.total ?? 20,
    tax: 0,
    discount: 0,
    total: overrides.total ?? 20,
    paymentMethod: overrides.paymentMethod ?? "efectivo",
    payments: Prisma.DbNull,
    branchId: overrides.branchId ?? branch1Id,
    status: overrides.status ?? "completada",
  }
}

describe("PrismaDashboardStatsQueryRepository (integración real con PostgreSQL)", () => {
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

  it("desglosa las ventas de hoy por sucursal con monto y transacciones", async () => {
    const today = new Date()
    // Sucursal Test: 100 + 60 = 160 en 2 ventas
    await prisma.sale.create({
      data: createSaleInput({ date: today, total: 100, paymentMethod: "efectivo" }),
    })
    await prisma.sale.create({
      data: createSaleInput({ date: today, total: 60, paymentMethod: "qr" }),
    })
    // Sucursal Norte: 40 en 1 venta completada + 30 cancelada (no cuenta)
    await prisma.sale.create({
      data: createSaleInput({ date: today, total: 40, paymentMethod: "efectivo", branchId: branch2Id }),
    })
    await prisma.sale.create({
      data: createSaleInput({
        date: today,
        total: 30,
        paymentMethod: "tarjeta",
        branchId: branch2Id,
        status: "cancelada",
      }),
    })
    // Venta de ayer: no debe contar en "hoy"
    await prisma.sale.create({
      data: createSaleInput({ date: new Date(Date.now() - 24 * 60 * 60 * 1000), total: 999 }),
    })

    const repository = new PrismaDashboardStatsQueryRepository(prisma)
    const stats = await repository.getStats()

    expect(stats.todaySalesTotal).toBe(200)
    expect(stats.todaySalesCount).toBe(3)
    // Desglose por sucursal ordenado por monto desc, sin canceladas ni de ayer
    expect(stats.salesByBranch).toEqual([
      { branch: "Sucursal Test", total: 160, count: 2 },
      { branch: "Sucursal Norte", total: 40, count: 1 },
    ])
  })

  it("devuelve salesByBranch vacío cuando no hay ventas hoy", async () => {
    // Solo una venta cancelada hoy (no cuenta)
    await prisma.sale.create({
      data: createSaleInput({ total: 50, status: "cancelada" }),
    })

    const repository = new PrismaDashboardStatsQueryRepository(prisma)
    const stats = await repository.getStats()

    expect(stats.todaySalesTotal).toBe(0)
    expect(stats.salesByBranch).toEqual([])
  })
})
