export interface ListSalesFilters {
  search?: string | null
  status?: string | null
  paymentMethod?: string | null
  dateFilter?: string | null
  startDate?: string | null
  endDate?: string | null
  installerId?: string | null
  branchId?: string | null
  date?: string | null
  page?: number | null
  limit?: number | null
}

export interface SalesPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedSalesResult {
  data: unknown[]
  pagination: SalesPagination
}

export interface SalesQueryRepository {
  list(filters: ListSalesFilters): Promise<unknown[] | PaginatedSalesResult>
  listPaginated?(filters: ListSalesFilters): Promise<PaginatedSalesResult>
}
