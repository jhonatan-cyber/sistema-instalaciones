import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getReportsAnalyticsWithPrismaMock = vi.fn()
const requirePermissionMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Error && "status" in r,
}))

vi.mock("@/modules/reports/interface/api/get-reports-analytics", () => ({
  getReportsAnalyticsWithPrisma: getReportsAnalyticsWithPrismaMock,
}))

describe("/api/reports/analytics", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns reports analytics through the adapter", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    getReportsAnalyticsWithPrismaMock.mockResolvedValueOnce({
      customerRetention: 10,
      averageOrderValue: 100,
      conversionRate: 20,
      topSellingHours: [{ hour: "10:00", sales: 200 }],
      salesTrend: [{ date: "2026-04-24", sales: 200, forecast: 220 }],
      customerSegments: [{ segment: "VIP", count: 1, value: 100 }],
      productPerformance: [
        { product: "Producto 1", sales: 200, profit: 80, stock: 5, quantity: 2 },
      ],
      branchPerformance: [{ branch: "Central", sales: 200, customers: 1, orders: 1 }],
      withdrawalStats: {
        total: 1,
        items: 2,
        byReason: [{ reason: "uso interno", quantity: 2 }],
      },
    })

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/reports/analytics?startDate=2026-04-01&endDate=2026-04-24&branchId=branch-1",
      ) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      customerRetention: 10,
      averageOrderValue: 100,
      conversionRate: 20,
      topSellingHours: [{ hour: "10:00", sales: 200 }],
      salesTrend: [{ date: "2026-04-24", sales: 200, forecast: 220 }],
      customerSegments: [{ segment: "VIP", count: 1, value: 100 }],
      productPerformance: [
        { product: "Producto 1", sales: 200, profit: 80, stock: 5, quantity: 2 },
      ],
      branchPerformance: [{ branch: "Central", sales: 200, customers: 1, orders: 1 }],
      withdrawalStats: {
        total: 1,
        items: 2,
        byReason: [{ reason: "uso interno", quantity: 2 }],
      },
    })
    expect(getReportsAnalyticsWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "branch-1",
    })
  })
})
