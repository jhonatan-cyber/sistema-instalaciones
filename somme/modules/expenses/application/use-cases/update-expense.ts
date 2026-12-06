import { assertValidExpenseInput, type ExpenseInput } from "../../domain/expense"
import type { UpdateExpenseRepository } from "../ports/update-expense-repository"

export class UpdateExpenseUseCase {
  constructor(private readonly repository: UpdateExpenseRepository) {}

  async execute(id: string, input: ExpenseInput) {
    assertValidExpenseInput(input)
    return this.repository.update(id, input)
  }
}
