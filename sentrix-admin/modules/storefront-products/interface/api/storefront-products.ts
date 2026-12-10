




import type {
  ListStorefrontProductsResponse,
  GetStorefrontProductResponse,
  ListOnSaleProductsResponse,
  ListStorefrontBrandsResponse,
  ListStorefrontCategoriesResponse,
} from "../../application/ports/storefront-product-repository"
import type {
  ListStorefrontProductsParams,
  GetStorefrontProductParams,
} from "../../domain/storefront-product"
import {
  ListStorefrontProductsUseCase,
  GetStorefrontProductUseCase,
  ListOnSaleProductsUseCase,
  ListStorefrontBrandsUseCase,
  ListStorefrontCategoriesUseCase,
} from "../../application/use-cases"
import {
  PrismaListStorefrontProductsRepository,
  PrismaGetStorefrontProductRepository,
  PrismaListOnSaleProductsRepository,
  PrismaListStorefrontBrandsRepository,
  PrismaListStorefrontCategoriesRepository,
} from "../../infrastructure/prisma/prisma-storefront-product-repository"
import {
  isStorefrontProductError,
  StorefrontProductNotFoundError,
} from "../../domain/errors"
import { PrismaSubcategoryQuery } from "../../infrastructure/prisma/prisma-subcategory-query"





const subcategoryQuery = new PrismaSubcategoryQuery()





const listProductsRepository = new PrismaListStorefrontProductsRepository()
const getProductRepository = new PrismaGetStorefrontProductRepository()
const listOnSaleRepository = new PrismaListOnSaleProductsRepository()
const listBrandsRepository = new PrismaListStorefrontBrandsRepository()
const listCategoriesRepository = new PrismaListStorefrontCategoriesRepository()

const listProductsUseCase = new ListStorefrontProductsUseCase(listProductsRepository, subcategoryQuery)
const getProductUseCase = new GetStorefrontProductUseCase(getProductRepository)
const listOnSaleUseCase = new ListOnSaleProductsUseCase(listOnSaleRepository)
const listBrandsUseCase = new ListStorefrontBrandsUseCase(listBrandsRepository)
const listCategoriesUseCase = new ListStorefrontCategoriesUseCase(listCategoriesRepository)





export async function listStorefrontProducts(
  params: ListStorefrontProductsParams,
): Promise<ListStorefrontProductsResponse> {
  return listProductsUseCase.execute(params);
}

export async function getStorefrontProduct(
  params: GetStorefrontProductParams,
): Promise<GetStorefrontProductResponse> {
  return getProductUseCase.execute(params);
}

export async function listOnSaleProducts(): Promise<ListOnSaleProductsResponse> {
  return listOnSaleUseCase.execute();
}

export async function listStorefrontBrands(
  baseUrl: string,
): Promise<ListStorefrontBrandsResponse> {
  return listBrandsUseCase.execute(baseUrl)
}

export async function listStorefrontCategories(): Promise<ListStorefrontCategoriesResponse> {
  return listCategoriesUseCase.execute()
}





export function handleStorefrontProductError(error: unknown): { error: string; status: number } {
  if (isStorefrontProductError(error)) {
    if (error instanceof StorefrontProductNotFoundError) {
      return { error: error.message, status: 404 }
    }
    return { error: error.message, status: 400 }
  }
  return { error: "Failed to process storefront product request", status: 500 }
}
