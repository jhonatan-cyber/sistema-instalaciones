import type {
  ReportsSalesFilters,
  ReportsSalesQueryRepository,
} from "../ports/reports-sales-query-repository"

export class GetReportsSalesUseCase {
  constructor(private readonly repository: ReportsSalesQueryRepository) {}

  async execute(filters: ReportsSalesFilters) {
    return this.repository.getReport(filters)
  }
}
