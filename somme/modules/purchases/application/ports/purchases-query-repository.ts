export interface ListPurchasesFilters {
  search?: string | null
  status?: string | null
  date?: string | null
  dateFrom?: string | null
  dateTo?: string | null
  dateFilter?: string | null
  branchId?: string | null
}

export interface PurchasesQueryRepository {
  list(filters: ListPurchasesFilters): Promise<unknown[]>
}
