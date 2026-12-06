import { beforeEach, describe, expect, it, vi } from "vitest"

const getDashboardStatsWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("next/cache", () => ({
  unstable_cache: (callback: () => Promise<unknown>) => callback,
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/reports/interface/api/get-dashboard-stats", () => ({
  getDashboardStatsWithPrisma: getDashboardStatsWithPrismaMock,
}))

describe("/api/dashboard/stats", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns dashboard stats through the adapter", async () => {
    getDashboardStatsWithPrismaMock.mockResolvedValueOnce({
      todaySalesTotal: 100,
      todaySalesCount: 2,
      totalProducts: 30,
      lowStockCount: 4,
      pendingCommissionsTotal: 25,
      pendingCommissionsCount: 1,
      recentSales: [],
      lowStockProducts: [],
      operationalAlerts: [],
    })

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/dashboard/stats") as any)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      todaySalesTotal: 100,
      todaySalesCount: 2,
      totalProducts: 30,
      lowStockCount: 4,
      pendingCommissionsTotal: 25,
      pendingCommissionsCount: 1,
      recentSales: [],
      lowStockProducts: [],
      operationalAlerts: [],
    })
    expect(getDashboardStatsWithPrismaMock).toHaveBeenCalledWith(expect.any(Object))
  })
})
