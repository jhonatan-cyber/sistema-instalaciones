import { describe, expect, it, vi } from "vitest"
import { GetReportsAnalyticsUseCase } from "./get-reports-analytics"
import type { ReportsAnalyticsQueryRepository } from "../ports/reports-analytics-query-repository"

describe("GetReportsAnalyticsUseCase", () => {
  it("delegates reports analytics query", async () => {
    const repository: ReportsAnalyticsQueryRepository = {
      getAnalytics: vi.fn().mockResolvedValue({
        customerRetention: 10,
        averageOrderValue: 100,
        conversionRate: 20,
        topSellingHours: [],
        salesTrend: [],
        customerSegments: [],
        productPerformance: [],
        branchPerformance: [],
        withdrawalStats: {
          total: 0,
          items: 0,
          byReason: [],
        },
      }),
    }

    const useCase = new GetReportsAnalyticsUseCase(repository)
    const filters = {
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "branch-1",
    }

    await expect(useCase.execute(filters)).resolves.toEqual({
      customerRetention: 10,
      averageOrderValue: 100,
      conversionRate: 20,
      topSellingHours: [],
      salesTrend: [],
      customerSegments: [],
      productPerformance: [],
      branchPerformance: [],
      withdrawalStats: {
        total: 0,
        items: 0,
        byReason: [],
      },
    })
    expect(repository.getAnalytics).toHaveBeenCalledWith(filters)
  })
})
