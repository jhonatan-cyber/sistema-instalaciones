import type { CreateStockEntryInput } from "../../domain/stock-entry"

export interface StockEntryResponse {
  id: string
  productId: string
  productName?: string
  productCatalogId: string | null
  quantity: number
  userId: string
  userName: string
  reason: string
  notes: string | null
  branchId: string | null
  branchName: string | null
  date: string
  createdAt: string
  transferId?: string | null
  purchaseId?: string | null
}

export interface StockEntryListResponse {
  data: StockEntryResponse[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface StockEntryQueryRepository {
  list(params: {
    page?: number
    limit?: number
  }): Promise<StockEntryListResponse>
}

export interface StockEntryCreateRepository {
  create(input: CreateStockEntryInput): Promise<StockEntryResponse>
}

export interface StockEntryByIdRepository {
  getById(id: string): Promise<StockEntryResponse | null>
}