// InventoryRepository port - Interface for inventory data access

export interface InventoryEntity {
  id: string
  productCatalogId: string
  branchId: string | null
  stock: number
  status: string
  createdAt: Date
  updatedAt: Date
}

export interface IInventoryRepository {
  getByProductCatalogAndBranch(productCatalogId: string, branchId: string | null): Promise<InventoryEntity | null>
  listByProductCatalog(productCatalogId: string): Promise<InventoryEntity[]>
  listByBranch(branchId: string): Promise<InventoryEntity[]>
  adjustStock(productCatalogId: string, branchId: string | null, quantity: number): Promise<InventoryEntity>
  create(productCatalogId: string, branchId: string | null, initialStock: number): Promise<InventoryEntity>
}