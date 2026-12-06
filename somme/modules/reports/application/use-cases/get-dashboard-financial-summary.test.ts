import { describe, expect, it, vi } from "vitest"
import { GetDashboardFinancialSummaryUseCase } from "./get-dashboard-financial-summary"
import type { DashboardFinancialQueryRepository } from "../ports/dashboard-financial-query-repository"

describe("GetDashboardFinancialSummaryUseCase", () => {
  it("delegates the dashboard financial summary query", async () => {
    const repository: DashboardFinancialQueryRepository = {
      getSummary: vi.fn().mockResolvedValue({
        expenses: { total: 10, count: 2 },
        inventory: { totalProducts: 5, totalInvestment: 100 },
        sales: {
          totalSales: 200,
          totalInvestment: 120,
          profit: 80,
          profitPercentage: 40,
        },
      }),
    }

    const useCase = new GetDashboardFinancialSummaryUseCase(repository)
    const filters = {
      expensesStart: "2026-04-01",
      expensesEnd: "2026-04-24",
      expensesBranch: "branch-1",
    }

    await expect(useCase.execute(filters)).resolves.toEqual({
      expenses: { total: 10, count: 2 },
      inventory: { totalProducts: 5, totalInvestment: 100 },
      sales: {
        totalSales: 200,
        totalInvestment: 120,
        profit: 80,
        profitPercentage: 40,
      },
    })
    expect(repository.getSummary).toHaveBeenCalledWith(filters)
  })
})
