import { ExpenseDomainError } from "../../domain/errors"
import type { ExpenseDetailsRepository } from "../ports/expense-details-repository"

export class GetExpenseUseCase {
  constructor(private readonly repository: ExpenseDetailsRepository) {}

  async execute(id: string) {
    const expense = await this.repository.getById(id)

    if (!expense) {
      throw new ExpenseDomainError("Gasto no encontrado", 404)
    }

    return expense
  }
}
