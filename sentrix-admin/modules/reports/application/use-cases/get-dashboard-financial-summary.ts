import type {
  DashboardFinancialFilters,
  DashboardFinancialQueryRepository,
} from "../ports/dashboard-financial-query-repository"

export class GetDashboardFinancialSummaryUseCase {
  constructor(private readonly repository: DashboardFinancialQueryRepository) {}

  async execute(filters: DashboardFinancialFilters) {
    return this.repository.getSummary(filters)
  }
}
