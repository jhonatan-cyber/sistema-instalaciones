import { describe, expect, it, vi } from "vitest"
import { GetDashboardChartsUseCase } from "./get-dashboard-charts"
import type { DashboardChartsQueryRepository } from "../ports/dashboard-charts-query-repository"

describe("GetDashboardChartsUseCase", () => {
  it("normalizes the period and delegates the query", async () => {
    const repository: DashboardChartsQueryRepository = {
      getCharts: vi.fn().mockResolvedValue({
        salesByDay: [],
        topProducts: [],
        salesByCategory: [],
        paymentMethods: [],
      }),
    }

    const useCase = new GetDashboardChartsUseCase(repository)

    await expect(useCase.execute({ period: "weird" })).resolves.toEqual({
      salesByDay: [],
      topProducts: [],
      salesByCategory: [],
      paymentMethods: [],
    })

    expect(repository.getCharts).toHaveBeenCalledWith({ period: "7days" })
  })
})
