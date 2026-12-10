import { ExpenseDomainError } from "./errors"

export interface ExpenseInput {
  date: string | Date
  description: string
  amount: number | string
  category: string
  responsibleUserId: string
  branchId?: string | null
  notes?: string | null
}

export function assertValidExpenseInput(input: ExpenseInput) {
  if (!input.date || !input.description || !input.amount || !input.category || !input.responsibleUserId) {
    throw new ExpenseDomainError("Missing required fields")
  }

  if (!input.branchId) {
    throw new ExpenseDomainError("La sucursal es requerida")
  }
}

export function parseExpenseAmount(amount: number | string) {
  const parsedAmount = Number(amount)

  if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
    throw new ExpenseDomainError("El monto debe ser mayor a 0")
  }

  return parsedAmount
}
