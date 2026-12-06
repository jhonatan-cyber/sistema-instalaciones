import type {
  ExpensesQueryRepository,
  ListExpensesFilters,
} from "../ports/expenses-query-repository"

export class ListExpensesUseCase {
  constructor(private readonly repository: ExpensesQueryRepository) {}

  async execute(filters: ListExpensesFilters) {
    return this.repository.list(filters)
  }
}
