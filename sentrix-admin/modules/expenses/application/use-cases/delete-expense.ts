import type { DeleteExpenseRepository } from "../ports/delete-expense-repository"

export class DeleteExpenseUseCase {
  constructor(private readonly repository: DeleteExpenseRepository) {}

  async execute(id: string) {
    return this.repository.delete(id)
  }
}
