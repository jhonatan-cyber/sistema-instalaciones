import { beforeEach, describe, expect, it, vi } from "vitest"

const getDashboardFinancialSummaryWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/reports/interface/api/get-dashboard-financial-summary", () => ({
  getDashboardFinancialSummaryWithPrisma: getDashboardFinancialSummaryWithPrismaMock,
}))

describe("/api/dashboard/financial", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns the financial dashboard summary through the adapter", async () => {
    getDashboardFinancialSummaryWithPrismaMock.mockResolvedValueOnce({
      expenses: { total: 100, count: 2 },
      inventory: { totalProducts: 10, totalInvestment: 250 },
      sales: {
        totalSales: 500,
        totalInvestment: 300,
        profit: 200,
        profitPercentage: 40,
      },
    })

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/dashboard/financial?expensesBranch=branch-1&salesStart=2026-04-01&salesEnd=2026-04-24",
      ) as any,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      expenses: { total: 100, count: 2 },
      inventory: { totalProducts: 10, totalInvestment: 250 },
      sales: {
        totalSales: 500,
        totalInvestment: 300,
        profit: 200,
        profitPercentage: 40,
      },
    })
    expect(getDashboardFinancialSummaryWithPrismaMock).toHaveBeenCalledWith(
      expect.any(Object),
      {
        expensesStart: "",
        expensesEnd: "",
        expensesBranch: "branch-1",
        inventoryBranch: "all",
        salesBranch: "all",
        salesStart: "2026-04-01",
        salesEnd: "2026-04-24",
      },
    )
  })
})
