type ExpensePresenterInput = {
  branch?: {
    name?: string | null
  } | null
} & Record<string, unknown>

export function presentExpense(expense: ExpensePresenterInput) {
  return {
    ...expense,
    branchName: expense.branch?.name || null,
  }
}
