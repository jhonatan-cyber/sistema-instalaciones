/**
 * Storefront Product Domain Types
 * Core business types for storefront product operations
 */

/* ============================================================================
 * Filter Types (framework-agnostic)
 * ============================================================================ */

/**
 * Base filter params for catalog product queries
 * Framework-agnostic - used by application layer
 */
export interface StorefrontCatalogProductWhereParams {
  search?: string | null
}

/* ============================================================================
 * DTOs (Data Transfer Objects)
 * ============================================================================ */

export interface StorefrontProductDto {
  id: string
  code: string
  name: string
  description: string | null
  brand: string | null
  brandId: string | null
  brandLogo: string | null
  model: string | null
  nextArrivalDate: string | null
  price: number
  installerPrice: number
  originalPrice: number | null
  discountPercent: number | null
  onSale: boolean
  saleEndDate: string | null
  stock: number
  branchStocks?: Array<{
    branchId: string
    branchName: string
    branchType: "branch" | "warehouse" | "unknown"
    stock: number
  }>
  minimumStock: number
  unit: string
  active: boolean
  categoryId: string
  subcategoryId?: string | null
  category: string | null
  imageUrl: string | null
  photo: string | null
  images: string[]
  compatibleProducts?: StorefrontProductDto[]
  inStock: boolean
  lowStock: boolean
  createdAt: string
}

export interface StorefrontBrandDto {
  id: string
  name: string
  logo: string | null
  active: boolean
}

export interface StorefrontCategoryTreeDto {
  id: string
  name: string
  icon: string | null
  description: string | null
  active: boolean
  parentId: string | null
  children: StorefrontCategoryTreeDto[]
}

/* ============================================================================
 * Input Types
 * ============================================================================ */

export interface ListStorefrontProductsParams {
  search?: string
  categoryId?: string
  subcategoryId?: string
  brandId?: string
  page?: number
  limit?: number
}

export interface GetStorefrontProductParams {
  id: string
}

/* ============================================================================
 * Pagination Types
 * ============================================================================ */

export interface StorefrontProductsPagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ListStorefrontProductsResult {
  data: StorefrontProductDto[]
  pagination: StorefrontProductsPagination
}

export interface ListOnSaleProductsResult {
  data: StorefrontProductDto[]
  count: number
}

export interface ListStorefrontBrandsResult {
  data: StorefrontBrandDto[]
  count: number
}

export interface ListStorefrontCategoriesResult {
  data: StorefrontCategoryTreeDto[]
  count: number
}
