// ProductRepository port - Interface for product data access
import type { ProductListQuery } from "../dto/ProductDTO"

export interface CreateProductData {
  code: string
  name: string
  categoryId: string
  parentId?: string | null
  purchasePrice: number
  salePrice: number
  stock: number
  minimumStock: number
  unit: string
  supplierId?: string
  brandId?: string
  description?: string
  model?: string
  nextArrivalDate?: Date | string | null
  photo?: string
  photos?: string[]
  branchId?: string
  catalogProductId?: string
}

export interface UpdateProductData {
  code?: string
  name?: string
  categoryId?: string
  parentId?: string | null
  purchasePrice?: number
  salePrice?: number
  stock?: number
  minimumStock?: number
  unit?: string
  supplierId?: string
  brandId?: string
  description?: string
  model?: string
  nextArrivalDate?: Date | string | null
  photo?: string
  photos?: string[]
  branchId?: string
  active?: boolean
}

export interface ProductFilter {
  search?: string
  categoryId?: string | null
  subcategoryId?: string | null
  supplierId?: string | null
  brandId?: string | null
  branchId?: string | null
  lowStock?: boolean
  activeOnly?: boolean
}

// Raw Prisma entity type (internal to infrastructure)
export interface ProductEntity {
  id: string
  code: string
  name: string
  categoryId: string
  parentId: string | null
  purchasePrice: number
  salePrice: number
  stock: number
  minimumStock: number
  unit: string
  supplierId: string | null
  createdAt: Date
  active: boolean
  brandText: string | null
  brandId: string | null
  description: string | null
  model: string | null
  nextArrivalDate: Date | null
  photo: string | null
  photos: string[]
  catalogProductId: string | null
  branchId: string | null
  // Relations (optional, used for mapping)
  category?: { name?: string } | null
  parent?: { name?: string } | null
  supplier?: unknown
  brand?: { name?: string } | null
  branch?: { name?: string } | null
}

// ProductHistoryEntity - For audit trail
export interface ProductHistoryEntity {
  id: string
  occurredAt: string
  sourceType: "stock_entry" | "withdrawal" | "transfer" | "purchase" | "sale" | "vehicle_movement" | "activity_log"
  direction: "in" | "out" | "neutral"
  quantity: number
  title: string
  detail?: string
  branchName?: string | null
  actorName?: string | null
  referenceId?: string
}

// ProductExportEntity - For export
export interface ProductExportEntity {
  id: string
  code: string
  name: string
  branchName?: string
  brand: string | null
  model: string | null
  category: { id: string; name: string } | null
  supplier: { id: string; name: string } | null
  salePrice: number
  purchasePrice: number
  minimumStock: number
  stock: number
  active?: boolean
  totalStock?: number
  unit: string
  description: string | null
  photo: string | null
  branchCount?: number
  branchProducts?: Array<{
    id: string
    code: string
    name: string
    branchName?: string
    stock: number
    minimumStock: number
    unit: string
    salePrice: number
    active: boolean
  }>
}

export interface IProductRepository {
  list(query: ProductFilter): Promise<ProductEntity[]>
  getById(id: string): Promise<ProductEntity | null>
  getByCode(code: string): Promise<ProductEntity | null>
  create(data: CreateProductData): Promise<ProductEntity>
  update(id: string, data: UpdateProductData): Promise<ProductEntity>
  delete(id: string): Promise<void>
  adjustStock(id: string, quantity: number): Promise<ProductEntity>
  count(query: ProductFilter): Promise<number>
  getHistory(id: string, limit?: number): Promise<ProductHistoryEntity[] | null>
  listForExport(filter: ProductFilter): Promise<ProductExportEntity[]>
}
