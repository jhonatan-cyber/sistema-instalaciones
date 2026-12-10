import type { ProductInput } from "../../domain/product"

export interface ProductResponse {
  id: string
  code: string
  name: string
  catalogProductId?: string | null
  categoryId: string
  category?: { id: string; name: string }
  parentId?: string | null
  subcategoryId?: string | null
  subcategory?: { id: string; name: string } | null
  purchasePrice: number
  salePrice: number
  installerPrice?: number;
  customerPrice?: number;
  stock: number
  minimumStock: number
  unit: string
  supplierId?: string | null
  supplier?: { id: string; name: string } | null
  brandId?: string | null
  brand?: { id: string; name: string } | null
  model?: string | null
  nextArrivalDate?: string | null
  description?: string | null
  photo?: string | null
  photos?: string[]
  active: boolean
  createdAt: string
  updatedAt?: string
  createdByUserId?: string | null
  createdByName?: string | null
}

export interface ProductListResponse {
  data: ProductResponse[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface ProductHistoryEntry {
  id: string
  occurredAt: string
  sourceType:
    | "stock_entry"
    | "withdrawal"
    | "transfer"
    | "purchase"
    | "sale"
    | "vehicle_movement"
    | "activity_log"
  direction: "in" | "out" | "neutral"
  quantity: number
  stockBefore?: number | null
  stockAfter?: number | null
  title: string
  detail?: string
  branchName?: string | null
  actorName?: string | null
  referenceId?: string
}

export interface ProductExportItem {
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
    code: string
    name: string
    branchName?: string
    active: boolean
    stock: number
    minimumStock: number
    unit: string
    salePrice: number
  }>
}

export interface ProductStatsResponse {
  total: number
  active: number
  lowStock: number
  inventoryValue: number
  potentialProfit: number
}

export interface CreateProductRepository {
  create(input: ProductInput): Promise<ProductResponse>
}

export interface UpdateProductRepository {
  update(id: string, input: Partial<ProductInput>, userId?: string): Promise<ProductResponse>
  delete(id: string): Promise<{ message: string; deletedProducts: number; deletedCatalog: boolean }>
  toggleActive(id: string, active: boolean, branchId?: string): Promise<ProductResponse>
}

export interface ProductQueryRepository {
  list(params: {
    search?: string
    categoryId?: string
    subcategoryId?: string
    supplierId?: string
    brandId?: string
    branchId?: string
    lowStock?: boolean
    page?: number
    limit?: number
    grouped?: boolean
    customerPriceMultiplier?: number
  }): Promise<ProductListResponse>
  getById(id: string, branchId?: string): Promise<ProductResponse | null>
  getByCode(code: string): Promise<ProductResponse | null>
  getHistory(id: string, limit?: number): Promise<ProductHistoryEntry[] | null>
  listForExport(params: {
    search?: string
    categoryId?: string | null
    subcategoryId?: string | null
    supplierId?: string | null
    branchId?: string | null
  }): Promise<ProductExportItem[]>
}

export interface ProductStatsRepository {
  getStats(filters?: {
    search?: string | null
    categoryId?: string | null
    subcategoryId?: string | null
    supplierId?: string | null
    brandId?: string | null
    branchId?: string | null
  }): Promise<ProductStatsResponse>
}
