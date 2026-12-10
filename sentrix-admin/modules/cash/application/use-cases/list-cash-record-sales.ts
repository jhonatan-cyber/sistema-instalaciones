import type { CashRecordSalesQueryRepository } from "../ports/cash-record-sales-query-repository"

export class ListCashRecordSalesUseCase {
  constructor(private readonly repository: CashRecordSalesQueryRepository) {}

  async execute(cashRecordId: string) {
    return this.repository.listSales(cashRecordId)
  }
}
