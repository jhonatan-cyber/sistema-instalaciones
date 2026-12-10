export interface ListExpensesFilters {
  search?: string | null
  category?: string | null
  date?: string | null
  dateFrom?: string | null
  dateTo?: string | null
  dateFilter?: string | null
  branchId?: string | null
}

export interface ExpensesQueryRepository {
  list(filters: ListExpensesFilters): Promise<unknown[]>
}
