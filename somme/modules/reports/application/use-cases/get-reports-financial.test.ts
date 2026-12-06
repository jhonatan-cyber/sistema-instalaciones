import { describe, expect, it, vi } from "vitest"
import { GetReportsFinancialUseCase } from "./get-reports-financial"
import type { ReportsFinancialQueryRepository } from "../ports/reports-financial-query-repository"

describe("GetReportsFinancialUseCase", () => {
  it("delegates financial report query", async () => {
    const repository: ReportsFinancialQueryRepository = {
      getReport: vi.fn().mockResolvedValue({
        totalIncome: 100,
        totalExpenses: 20,
        totalPurchases: 40,
        netProfit: 50,
        profitMargin: 50,
        roi: 125,
        incomeByDay: [],
        expensesByCategory: [],
        incomeByPaymentMethod: [],
        cashFlow: [],
        profitByBranch: [],
        comparison: undefined,
      }),
    }

    const useCase = new GetReportsFinancialUseCase(repository)
    const filters = {
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "branch-1",
      compare: true,
    }

    await expect(useCase.execute(filters)).resolves.toEqual({
      totalIncome: 100,
      totalExpenses: 20,
      totalPurchases: 40,
      netProfit: 50,
      profitMargin: 50,
      roi: 125,
      incomeByDay: [],
      expensesByCategory: [],
      incomeByPaymentMethod: [],
      cashFlow: [],
      profitByBranch: [],
      comparison: undefined,
    })
    expect(repository.getReport).toHaveBeenCalledWith(filters)
  })
})
