




import type { ExpenseInput } from "../expense"




export function validateExpenseInput(
  input: Partial<ExpenseInput>,
): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!input.date) {
    errors.push("La fecha es requerida")
  }

  if (!input.description?.trim()) {
    errors.push("La descripción es requerida")
  }

  const parsedAmount = Number(input.amount ?? "NaN")
  if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
    errors.push("El monto debe ser mayor a 0")
  }

  if (!input.category?.trim()) {
    errors.push("La categoría es requerida")
  }

  if (!input.responsibleUserId) {
    errors.push("El usuario responsable es requerido")
  }

  if (!input.branchId) {
    errors.push("La sucursal es requerida")
  }

  return { valid: errors.length === 0, errors }
}




export function normalizeExpenseAmount(amount: number | string | null | undefined): number {
  const parsed = Number(amount ?? "NaN")

  if (Number.isNaN(parsed)) {
    return 0
  }

  return Math.max(0, parsed)
}




export function isRecurringExpenseCategory(
  category: string,
  recurringCategories: string[],
): boolean {
  return recurringCategories.some(
    (recurring) => category.toLowerCase().trim() === recurring.toLowerCase().trim(),
  )
}




export function groupExpensesByCategory<T extends { category: string; amount: number }>(
  expenses: T[],
): Map<string, { total: number; count: number; expenses: T[] }> {
  const grouped = new Map<string, { total: number; count: number; expenses: T[] }>()

  for (const expense of expenses) {
    const category = expense.category
    const existing = grouped.get(category)

    if (existing) {
      existing.total += expense.amount
      existing.count += 1
      existing.expenses.push(expense)
    } else {
      grouped.set(category, {
        total: expense.amount,
        count: 1,
        expenses: [expense],
      })
    }
  }

  return grouped
}




export function calculateTotalExpenses<T extends { amount: number }>(
  expenses: T[],
): number {
  return expenses.reduce((sum, expense) => sum + Number(expense.amount ?? 0), 0)
}




export function determineExpenseRisk(input: {
  amount: number
  category: string
  threshold?: number
}): "normal" | "elevated" | "high" {
  const threshold = input.threshold ?? 1000
  const amount = Number(input.amount ?? 0)

  if (amount > threshold * 5) {
    return "high"
  }

  if (amount > threshold) {
    return "elevated"
  }

  return "normal"
}




export function canDeleteExpense(input: {
  status?: string | null
  date?: Date | string | null
}): { canDelete: boolean; reason?: string } {
  if (input.status === "cancelada") {
    return {
      canDelete: false,
      reason: "No se puede eliminar una expense cancelada",
    }
  }

  return { canDelete: true }
}