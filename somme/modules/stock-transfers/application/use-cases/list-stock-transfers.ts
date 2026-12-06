import type {
  ListedStockTransfer,
  ListStockTransfersFilters,
  StockTransferQueryRepository,
} from "../ports/stock-transfer-query-repository"

export class ListStockTransfersUseCase {
  constructor(private readonly repository: StockTransferQueryRepository) {}

  async execute(filters: ListStockTransfersFilters): Promise<ListedStockTransfer[]> {
    return this.repository.list(filters)
  }
}
