import { describe, expect, it, vi } from "vitest"
import { GetReportsSalesUseCase } from "./get-reports-sales"
import type { ReportsSalesQueryRepository } from "../ports/reports-sales-query-repository"

describe("GetReportsSalesUseCase", () => {
  it("delegates sales report query", async () => {
    const repository: ReportsSalesQueryRepository = {
      getReport: vi.fn().mockResolvedValue({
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
      }),
    }

    const useCase = new GetReportsSalesUseCase(repository)
    const filters = {
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "branch-1",
      compare: true,
    }

    await expect(useCase.execute(filters)).resolves.toEqual({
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
    expect(repository.getReport).toHaveBeenCalledWith(filters)
  })
})
