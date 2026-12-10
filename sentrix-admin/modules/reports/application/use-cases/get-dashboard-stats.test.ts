import { describe, expect, it, vi } from "vitest"
import { GetDashboardStatsUseCase } from "./get-dashboard-stats"
import type { DashboardStatsQueryRepository } from "../ports/dashboard-stats-query-repository"

describe("GetDashboardStatsUseCase", () => {
  it("delegates dashboard stats query", async () => {
    const repository: DashboardStatsQueryRepository = {
      getStats: vi.fn().mockResolvedValue({
        todaySalesTotal: 100,
        todaySalesCount: 2,
        totalProducts: 30,
        lowStockCount: 4,
        pendingCommissionsTotal: 15,
        pendingCommissionsCount: 1,
        recentSales: [],
        lowStockProducts: [],
        operationalAlerts: [],
      }),
    }

    const useCase = new GetDashboardStatsUseCase(repository)

    await expect(useCase.execute()).resolves.toEqual({
      todaySalesTotal: 100,
      todaySalesCount: 2,
      totalProducts: 30,
      lowStockCount: 4,
      pendingCommissionsTotal: 15,
      pendingCommissionsCount: 1,
      recentSales: [],
      lowStockProducts: [],
      operationalAlerts: [],
    })
    expect(repository.getStats).toHaveBeenCalledWith(undefined)
  })
})
