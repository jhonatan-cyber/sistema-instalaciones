import type { AdaptiveDashboardQueryRepository } from "../ports/adaptive-dashboard-query-repository"

export class GetAdaptiveDashboardUseCase {
  constructor(private readonly repository: AdaptiveDashboardQueryRepository) {}

  async execute(input: { modules?: string[]; userId?: string | null }) {
    if (!input.modules || input.modules.length === 0) {
      return {}
    }

    return this.repository.getStats({
      modules: input.modules,
      userId: input.userId,
    })
  }
}
