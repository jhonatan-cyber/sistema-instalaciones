import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getReportsFinancialWithPrismaMock = vi.fn()
const requirePermissionMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Error && "status" in r,
}))

vi.mock("@/modules/reports/interface/api/get-reports-financial", () => ({
  getReportsFinancialWithPrisma: getReportsFinancialWithPrismaMock,
}))

describe("/api/reports/financial", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns financial report through the adapter", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    getReportsFinancialWithPrismaMock.mockResolvedValueOnce({
      totalIncome: 100,
      totalExpenses: 20,
      totalPurchases: 30,
      netProfit: 50,
      profitMargin: 50,
      roi: 166.67,
      incomeByDay: [],
      expensesByCategory: [],
      incomeByPaymentMethod: [],
      cashFlow: [],
      profitByBranch: [],
      comparison: undefined,
    })

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/reports/financial?startDate=2026-04-01&endDate=2026-04-24&branchId=branch-1&compare=true",
      ) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      totalIncome: 100,
      totalExpenses: 20,
      totalPurchases: 30,
      netProfit: 50,
      profitMargin: 50,
      roi: 166.67,
      incomeByDay: [],
      expensesByCategory: [],
      incomeByPaymentMethod: [],
      cashFlow: [],
      profitByBranch: [],
      comparison: undefined,
    })
    expect(getReportsFinancialWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "branch-1",
      compare: true,
    })
  })
})
