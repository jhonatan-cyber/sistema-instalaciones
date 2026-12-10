import type {
  CashRecordQueryRepository,
  ListCashRecordsFilters,
} from "../ports/cash-record-query-repository"

export class ListCashRecordsUseCase {
  constructor(private readonly repository: CashRecordQueryRepository) {}

  async execute(filters: ListCashRecordsFilters) {
    return this.repository.list(filters)
  }
}
