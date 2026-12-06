import { describe, expect, it, vi } from "vitest"
import { GetAdaptiveDashboardUseCase } from "./get-adaptive-dashboard"
import type { AdaptiveDashboardQueryRepository } from "../ports/adaptive-dashboard-query-repository"

describe("GetAdaptiveDashboardUseCase", () => {
  it("returns empty object when no modules are requested", async () => {
    const repository: AdaptiveDashboardQueryRepository = {
      getStats: vi.fn(),
    }

    const useCase = new GetAdaptiveDashboardUseCase(repository)

    await expect(useCase.execute({ modules: [] })).resolves.toEqual({})
    expect(repository.getStats).not.toHaveBeenCalled()
  })

  it("delegates adaptive dashboard query", async () => {
    const repository: AdaptiveDashboardQueryRepository = {
      getStats: vi.fn().mockResolvedValue({ sales: { todayTotal: 10 } }),
    }

    const useCase = new GetAdaptiveDashboardUseCase(repository)

    await expect(
      useCase.execute({ modules: ["sales"], userId: "user-1" }),
    ).resolves.toEqual({ sales: { todayTotal: 10 } })
    expect(repository.getStats).toHaveBeenCalledWith({
      modules: ["sales"],
      userId: "user-1",
    })
  })
})
