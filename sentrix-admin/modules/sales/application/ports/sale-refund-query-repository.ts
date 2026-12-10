export interface SaleRefundQueryRepository {
  list(filters: {
    saleId?: string | null
    cashRecordId?: string | null
  }): Promise<unknown>
}
