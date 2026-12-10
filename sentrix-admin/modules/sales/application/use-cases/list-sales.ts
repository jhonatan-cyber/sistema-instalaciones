import type {
  ListSalesFilters,
  SalesQueryRepository,
} from "../ports/sales-query-repository"

export class ListSalesUseCase {
  constructor(private readonly repository: SalesQueryRepository) {}

  async execute(filters: ListSalesFilters) {
    return this.repository.list(filters)
  }
}
