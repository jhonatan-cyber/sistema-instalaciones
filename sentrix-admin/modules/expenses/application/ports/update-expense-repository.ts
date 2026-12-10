import type { ExpenseInput } from "../../domain/expense"

export interface UpdateExpenseRepository {
  update(id: string, input: ExpenseInput): Promise<unknown>
}
