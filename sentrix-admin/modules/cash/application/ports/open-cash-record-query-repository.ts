export interface GetOpenCashRecordFilters {
  branchId?: string | null
  userId?: string | null
}

export interface OpenCashRecordQueryRepository {
  getOpen(filters: GetOpenCashRecordFilters): Promise<unknown>
}
