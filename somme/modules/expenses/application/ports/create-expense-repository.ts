import type { ExpenseInput } from "../../domain/expense"

export interface CreateExpenseRepository {
  create(input: ExpenseInput): Promise<unknown>
}
