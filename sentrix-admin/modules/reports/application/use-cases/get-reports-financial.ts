import type {
  ReportsFinancialFilters,
  ReportsFinancialQueryRepository,
} from "../ports/reports-financial-query-repository"

export class GetReportsFinancialUseCase {
  constructor(private readonly repository: ReportsFinancialQueryRepository) {}

  async execute(filters: ReportsFinancialFilters) {
    return this.repository.getReport(filters)
  }
}
