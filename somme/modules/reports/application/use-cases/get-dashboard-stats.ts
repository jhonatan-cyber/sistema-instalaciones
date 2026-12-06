import type { DashboardStatsQueryRepository } from "../ports/dashboard-stats-query-repository"

export class GetDashboardStatsUseCase {
  constructor(private readonly repository: DashboardStatsQueryRepository) {}

  async execute(branchId?: string) {
    return this.repository.getStats(branchId)
  }
}
