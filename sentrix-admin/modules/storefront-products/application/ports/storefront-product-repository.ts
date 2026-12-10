




import type {
  StorefrontProductDto,
  ListStorefrontProductsParams,
  ListStorefrontProductsResult,
  ListOnSaleProductsResult,
  ListStorefrontBrandsResult,
  ListStorefrontCategoriesResult,
} from "../../domain/storefront-product"





export interface ListStorefrontProductsRepository {
  list(params: ListStorefrontProductsParams): Promise<{
    products: unknown[]
    total: number
  }>
}

export interface GetStorefrontProductRepository {
  getById(id: string): Promise<unknown | null>
}

export interface ListOnSaleProductsRepository {
  listOnSale(): Promise<unknown[]>
}

export interface ListStorefrontBrandsRepository {
  listBrands(): Promise<unknown[]>
}

export interface ListStorefrontCategoriesRepository {
  listCategories(): Promise<unknown[]>
}





export type StorefrontProductResponse = StorefrontProductDto

export type ListStorefrontProductsResponse = ListStorefrontProductsResult

export interface GetStorefrontProductResponse {
  data: StorefrontProductDto | null
}

export type ListOnSaleProductsResponse = ListOnSaleProductsResult

export type ListStorefrontBrandsResponse = ListStorefrontBrandsResult

export type ListStorefrontCategoriesResponse = ListStorefrontCategoriesResult
