import { beforeEach, describe, expect, it, vi } from "vitest"
import { todayBoliviaRange } from "@/lib/server/date-utils"
import { getNormalizedInventoryEntries } from "@/modules/products-catalog/infrastructure/prisma/inventory-metrics"
import { PrismaDashboardStatsQueryRepository } from "./prisma-dashboard-stats-query-repository"

// El inventario usa el prisma global (@/lib/prisma), no el inyectado —
// se mockea a nivel de módulo para aislar el test.
vi.mock("@/modules/products-catalog/infrastructure/prisma/inventory-metrics", () => ({
  getNormalizedInventoryEntries: vi.fn().mockResolvedValue([]),
  getInventorySummaryByCatalog: vi.fn().mockReturnValue({
    lowStockProducts: [],
    lowStockCount: 0,
    totalProducts: 0,
  }),
}))

type StatsPrismaClient = ConstructorParameters<typeof PrismaDashboardStatsQueryRepository>[0]

function makePrisma() {
  const saleGroupBy = vi.fn()
  const branchFindMany = vi.fn()
  const prisma = {
    sale: {
      aggregate: vi.fn().mockResolvedValue({ _sum: { total: 100 }, _count: 3 }),
      groupBy: saleGroupBy,
      findMany: vi.fn().mockResolvedValue([]),
    },
    branch: {
      findMany: branchFindMany,
    },
    commission: {
      aggregate: vi.fn().mockResolvedValue({ _sum: { amount: 0 }, _count: 0 }),
    },
    product: {
      count: vi.fn().mockResolvedValue(0),
    },
    stockTransfer: {
      count: vi.fn().mockResolvedValue(0),
    },
    vehicleProduct: {
      count: vi.fn().mockResolvedValue(0),
    },
    cashRecord: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    installation: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    purchase: {
      aggregate: vi.fn().mockResolvedValue({ _sum: { total: 0 }, _count: 0 }),
    },
  }
  return {
    prisma: prisma as unknown as StatsPrismaClient,
    saleGroupBy,
    branchFindMany,
  }
}

describe("PrismaDashboardStatsQueryRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("agrega ventas de hoy por sucursal con monto, transacciones y nombres", async () => {
    const { prisma, saleGroupBy, branchFindMany } = makePrisma()
    saleGroupBy.mockResolvedValue([
      { branchId: "branch-1", _sum: { total: 60 }, _count: 2 },
      { branchId: "branch-2", _sum: { total: 25 }, _count: 1 },
      { branchId: null, _sum: { total: 15 }, _count: 1 },
    ])
    branchFindMany.mockResolvedValue([
      { id: "branch-1", name: "Sucursal Centro" },
      { id: "branch-2", name: "Sucursal Norte" },
    ])

    const repository = new PrismaDashboardStatsQueryRepository(prisma)
    const stats = await repository.getStats()

    expect(prisma.sale.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        by: ["branchId"],
        where: expect.objectContaining({ status: "completada" }),
        _sum: { total: true },
        _count: true,
      }),
    )
    // Ordenado por monto desc, con nombre de sucursal y fallback "Sin sucursal"
    expect(stats.salesByBranch).toEqual([
      { branch: "Sucursal Centro", total: 60, count: 2 },
      { branch: "Sucursal Norte", total: 25, count: 1 },
      { branch: "Sin sucursal", total: 15, count: 1 },
    ])
  })

  it("filtra el desglose por sucursal a ventas de hoy completadas", async () => {
    const { prisma, saleGroupBy, branchFindMany } = makePrisma()
    saleGroupBy.mockResolvedValue([
      { branchId: "branch-1", _sum: { total: 80 }, _count: 2 },
    ])
    branchFindMany.mockResolvedValue([
      { id: "branch-1", name: "Sucursal Centro" },
    ])

    const repository = new PrismaDashboardStatsQueryRepository(prisma)
    const stats = await repository.getStats()

    expect(stats.salesByBranch).toEqual([
      { branch: "Sucursal Centro", total: 80, count: 2 },
    ])
    const groupByArgs = saleGroupBy.mock.calls[0][0] as {
      where: { date: { gte: Date }; status: string }
    }
    expect(groupByArgs.where.status).toBe("completada")
    expect(groupByArgs.where.date.gte).toBeInstanceOf(Date)
    const { gte: boliviaStartOfToday } = todayBoliviaRange()
    expect(groupByArgs.where.date.gte.getTime()).toBe(boliviaStartOfToday.getTime())
  })

  it("devuelve salesByBranch vacío cuando no hay ventas hoy", async () => {
    const { prisma, saleGroupBy, branchFindMany } = makePrisma()
    saleGroupBy.mockResolvedValue([])

    const repository = new PrismaDashboardStatsQueryRepository(prisma)
    const stats = await repository.getStats()

    expect(stats.salesByBranch).toEqual([])
    expect(branchFindMany).not.toHaveBeenCalled()
  })

  it("scopes all dashboard data sources to the requested branch", async () => {
    const { prisma, saleGroupBy } = makePrisma()
    saleGroupBy.mockResolvedValue([])
    const repository = new PrismaDashboardStatsQueryRepository(prisma)
    const getStatsForBranch = repository.getStats.bind(repository) as unknown as (
      branchId: string,
    ) => Promise<unknown>

    await getStatsForBranch("branch-1")

    expect(prisma.sale.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ branchId: "branch-1" }) }),
    )
    expect(prisma.sale.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ branchId: "branch-1" }) }),
    )
    expect(prisma.sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ branchId: "branch-1" }) }),
    )
    expect(getNormalizedInventoryEntries).toHaveBeenCalledWith(
      { branchId: "branch-1" },
      prisma,
    )
    expect(prisma.commission.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ sale: { is: { branchId: "branch-1" } } }),
      }),
    )
    expect(prisma.stockTransfer.count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [{ fromBranchId: "branch-1" }, { toBranchId: "branch-1" }],
        }),
      }),
    )
    expect(prisma.cashRecord.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ branchId: "branch-1" }) }),
    )
    expect(prisma.installation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ sale: { is: { branchId: "branch-1" } } }),
      }),
    )
    expect(prisma.purchase.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ branchId: "branch-1" }) }),
    )
  })
})
