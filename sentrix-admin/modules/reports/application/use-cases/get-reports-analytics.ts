import type {
  ReportsAnalyticsFilters,
  ReportsAnalyticsQueryRepository,
} from "../ports/reports-analytics-query-repository"

export class GetReportsAnalyticsUseCase {
  constructor(private readonly repository: ReportsAnalyticsQueryRepository) {}

  async execute(filters: ReportsAnalyticsFilters) {
    return this.repository.getAnalytics(filters)
  }
}
