// ProductDTO - Data Transfer Object for products (frontend-facing)

export interface ProductDTO {
  id: string
  code: string
  name: string
  categoryId: string
  category?: string | null
  subcategoryId?: string | null
  subcategory?: string | null
  purchasePrice: number
  salePrice: number
  stock: number
  minimumStock: number
  unit: string
  supplierId: string | null
  supplier?: unknown | null
  branchId: string | null
  branchName: string | null
  brandId: string | null
  brand: string | null
  model: string | null
  nextArrivalDate: string | null
  description: string | null
  photo: string | null
  photos: string[]
  active: boolean
  createdAt: string
  catalogProductId: string | null
}

export interface ProductCatalogDTO {
  id: string
  code: string | null
  name: string
  categoryId: string
  purchasePrice: number
  salePrice: number
  minimumStock: number
  unit: string
  supplierId: string | null
  active: boolean
  createdAt: string
  updatedAt: string
  brandId: string | null
  brand?: string | null
  description: string | null
  model: string | null
  nextArrivalDate: string | null
  photo: string | null
  photos: string[]
  onSale: boolean
  originalPrice: number | null
  discountPercent: number | null
  saleStartDate: string | null
  saleEndDate: string | null
}

export interface InventoryDTO {
  id: string
  productCatalogId: string
  branchId: string | null
  stock: number
  status: string
  createdAt: string
  updatedAt: string
  branchName?: string | null
}

export interface ProductListQuery {
  search?: string
  categoryId?: string | null
  subcategoryId?: string | null
  supplierId?: string | null
  brandId?: string | null
  branchId?: string | null
  lowStock?: boolean
  activeOnly?: boolean
}

// ProductHistoryDTO - For audit trail
export interface ProductHistoryDTO {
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

// ProductStatsDTO - For statistics
export interface ProductStatsDTO {
  total: number
  active: number
  lowStock: number
  inventoryValue: number
}

// ProductExportDTO - For export (CSV/Excel)
export interface ProductExportDTO {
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
