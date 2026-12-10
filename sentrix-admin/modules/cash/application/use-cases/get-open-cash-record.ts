import type {
  GetOpenCashRecordFilters,
  OpenCashRecordQueryRepository,
} from "../ports/open-cash-record-query-repository"

export class GetOpenCashRecordUseCase {
  constructor(private readonly repository: OpenCashRecordQueryRepository) {}

  async execute(filters: GetOpenCashRecordFilters) {
    return this.repository.getOpen(filters)
  }
}
