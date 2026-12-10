import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getReportsSalesWithPrismaMock = vi.fn()
const requirePermissionMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Error && "status" in r,
}))

vi.mock("@/modules/reports/interface/api/get-reports-sales", () => ({
  getReportsSalesWithPrisma: getReportsSalesWithPrismaMock,
}))

describe("/api/reports/sales", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns sales report through the adapter", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    getReportsSalesWithPrismaMock.mockResolvedValueOnce({
      totalSales: 100,
      totalOrders: 2,
      averageTicket: 50,
      totalCustomers: 2,
      totalItems: 3,
      cancelledSales: 1,
      totalInvestment: 40,
      totalProfit: 60,
      profitMargin: 60,
      salesByDay: [],
      topProducts: [],
      salesByBranch: [],
      salesByPaymentMethod: [],
      salesByHour: [],
      salesList: [],
      comparison: undefined,
    })

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/reports/sales?startDate=2026-04-01&endDate=2026-04-24&branchId=branch-1&compare=true&compareStartDate=2026-03-01&compareEndDate=2026-03-31",
      ) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      totalSales: 100,
      totalOrders: 2,
      averageTicket: 50,
      totalCustomers: 2,
      totalItems: 3,
      cancelledSales: 1,
      totalInvestment: 40,
      totalProfit: 60,
      profitMargin: 60,
      salesByDay: [],
      topProducts: [],
      salesByBranch: [],
      salesByPaymentMethod: [],
      salesByHour: [],
      salesList: [],
      comparison: undefined,
    })
    expect(getReportsSalesWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "branch-1",
      compare: true,
      compareStartDate: "2026-03-01",
      compareEndDate: "2026-03-31",
    })
  })
})
