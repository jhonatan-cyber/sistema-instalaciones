import type {
  ListPurchasesFilters,
  PurchasesQueryRepository,
} from "../ports/purchases-query-repository"

export class ListPurchasesUseCase {
  constructor(private readonly repository: PurchasesQueryRepository) {}

  async execute(filters: ListPurchasesFilters) {
    return this.repository.list(filters)
  }
}
