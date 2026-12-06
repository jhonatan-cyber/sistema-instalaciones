export interface CashRecordSalesQueryRepository {
  listSales(cashRecordId: string): Promise<unknown[]>
}
