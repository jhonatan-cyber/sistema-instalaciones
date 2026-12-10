import { assertValidExpenseInput, type ExpenseInput } from "../../domain/expense"
import type { CreateExpenseRepository } from "../ports/create-expense-repository"

export class CreateExpenseUseCase {
  constructor(private readonly repository: CreateExpenseRepository) {}

  async execute(input: ExpenseInput) {
    assertValidExpenseInput(input)
    return this.repository.create(input)
  }
}
