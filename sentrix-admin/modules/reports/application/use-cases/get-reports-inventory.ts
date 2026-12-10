import type {
  ReportsInventoryFilters,
  ReportsInventoryQueryRepository,
} from "../ports/reports-inventory-query-repository"

export class GetReportsInventoryUseCase {
  constructor(private readonly repository: ReportsInventoryQueryRepository) {}

  async execute(filters: ReportsInventoryFilters) {
    return this.repository.getReport(filters)
  }
}
