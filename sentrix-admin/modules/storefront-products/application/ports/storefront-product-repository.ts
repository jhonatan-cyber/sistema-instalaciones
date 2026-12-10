/**
 * Storefront Product Repository Ports
 * Interface definitions for storefront product data access
 */

import type {
  StorefrontProductDto,
  ListStorefrontProductsParams,
  ListStorefrontProductsResult,
  ListOnSaleProductsResult,
  ListStorefrontBrandsResult,
  ListStorefrontCategoriesResult,
} from "../../domain/storefront-product"

/* ============================================================================
 * Repository Interfaces
 * ============================================================================ */

export interface ListStorefrontProductsRepository {
  list(params: ListStorefrontProductsParams): Promise<{
    products: unknown[] // Raw Prisma result before mapping
    total: number
  }>
}

export interface GetStorefrontProductRepository {
  getById(id: string): Promise<unknown | null> // Raw Prisma result
}

export interface ListOnSaleProductsRepository {
  listOnSale(): Promise<unknown[]> // Raw Prisma result
}

export interface ListStorefrontBrandsRepository {
  listBrands(): Promise<unknown[]>
}

export interface ListStorefrontCategoriesRepository {
  listCategories(): Promise<unknown[]>
}

/* ============================================================================
 * Response Types (Mapped)
 * ============================================================================ */

export type StorefrontProductResponse = StorefrontProductDto

export type ListStorefrontProductsResponse = ListStorefrontProductsResult

export interface GetStorefrontProductResponse {
  data: StorefrontProductDto | null
}

export type ListOnSaleProductsResponse = ListOnSaleProductsResult

export type ListStorefrontBrandsResponse = ListStorefrontBrandsResult

export type ListStorefrontCategoriesResponse = ListStorefrontCategoriesResult
