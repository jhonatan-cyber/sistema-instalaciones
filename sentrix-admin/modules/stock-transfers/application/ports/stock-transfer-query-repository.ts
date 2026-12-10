export interface ListStockTransfersFilters {
  fromBranchId?: string | null
  toBranchId?: string | null
}

export interface ListedStockTransferItem {
  id: string
  productCatalogId: string
  quantity: number
  product: {
    name: string
    code: string
  }
}

export interface ListedStockTransfer {
  id: string
  fromBranchId: string | null
  toBranchId: string | null
  status?: string
  fromBranch: { name: string } | null
  toBranch: { name: string } | null
  userId: string
  user: { firstName: string; lastName: string }
  notes?: string | null
  createdAt: Date
  items: ListedStockTransferItem[]
}

export interface StockTransferQueryRepository {
  list(filters: ListStockTransfersFilters): Promise<ListedStockTransfer[]>
}
