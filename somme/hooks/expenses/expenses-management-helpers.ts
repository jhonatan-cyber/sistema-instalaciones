import type { Expense } from "@/lib/types"

export interface ExpenseStats {
  total: number
  totalAmount: number
  thisMonth: number
  lastMonth: number
}

export function paginateExpenses(
  expenses: Expense[],
  currentPage: number,
  itemsPerPage: number,
) {
  return expenses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  )
}

export function calculateExpenseStats(expenses: Expense[]): ExpenseStats {
  const total = expenses.length
  const totalAmount = expenses.reduce((sum, expense) => sum + expense.amount, 0)

  const now = new Date()
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

  const thisMonth = expenses
    .filter((expense) => new Date(expense.date) >= thisMonthStart)
    .reduce((sum, expense) => sum + expense.amount, 0)

  const lastMonth = expenses
    .filter((expense) => {
      const date = new Date(expense.date)
      return date >= lastMonthStart && date <= lastMonthEnd
    })
    .reduce((sum, expense) => sum + expense.amount, 0)

  return { total, totalAmount, thisMonth, lastMonth }
}

export function getExpensesEmptyMessage(filters: {
  search: string
  categoryFilter: string
  dateFilter: string
}) {
  return filters.search ||
    filters.categoryFilter !== "all" ||
    filters.dateFilter !== "all"
    ? "No se encontraron gastos con los filtros aplicados"
    : "No hay gastos registrados"
}
