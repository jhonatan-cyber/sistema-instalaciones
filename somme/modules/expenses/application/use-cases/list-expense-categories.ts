import type { ExpenseCategoriesQueryRepository } from "../ports/expense-categories-query-repository"

export class ListExpenseCategoriesUseCase {
  constructor(private readonly repository: ExpenseCategoriesQueryRepository) {}

  async execute() {
    return this.repository.list()
  }
}
