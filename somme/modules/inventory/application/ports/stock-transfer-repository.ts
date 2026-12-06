import type { TransferItemInput } from "../../domain/stock-transfer"

export interface InventoryProduct {
  id: string
  name: string
  stock: number
}

export interface CompletedStockTransferRecord {
  id: string
  fromBranchId: string | null
  toBranchId: string | null
}

export interface CreateCompletedTransferRecordInput {
  fromBranchId: string
  toBranchId: string
  userId: string
  notes?: string | null
  items: TransferItemInput[]
}

export interface StockTransferRepository {
  createCompletedTransferRecord(
    input: CreateCompletedTransferRecordInput,
  ): Promise<CompletedStockTransferRecord>
  findBranchProduct(catalogProductId: string, branchId: string): Promise<InventoryProduct | null>
  ensureBranchProductFromCatalog(input: {
    catalogProductId: string
    branchId: string
    preferredProductId?: string | null
  }): Promise<InventoryProduct>
  decrementProductStock(productId: string, quantity: number): Promise<void>
  incrementProductStock(productId: string, quantity: number): Promise<void>
}
