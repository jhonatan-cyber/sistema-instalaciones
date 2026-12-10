import { SalesDomainError } from "../../domain/errors"
import type { SaleRefundQueryRepository } from "../ports/sale-refund-query-repository"

export class ListSaleRefundsUseCase {
  constructor(private readonly repository: SaleRefundQueryRepository) {}

  async execute(filters: { saleId?: string | null; cashRecordId?: string | null }) {
    if (!filters.saleId && !filters.cashRecordId) {
      throw new SalesDomainError("Se requiere saleId o cashRecordId")
    }

    return this.repository.list(filters)
  }
}
