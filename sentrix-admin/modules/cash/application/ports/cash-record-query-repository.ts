export interface ListCashRecordsFilters {
  search?: string | null
  branchId?: string | null
  startDate?: string | null
  endDate?: string | null
  status?: string | null
  month?: string | null
}

export interface CashRecordQueryRepository {
  list(filters: ListCashRecordsFilters): Promise<unknown[]>
}
