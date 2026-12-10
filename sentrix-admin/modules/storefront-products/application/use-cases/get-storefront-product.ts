/**
 * Get Storefront Product Use Case
 * Application layer use case for fetching a single storefront product
 */

import type {
  GetStorefrontProductRepository,
  GetStorefrontProductResponse,
} from "../ports/storefront-product-repository"
import type { GetStorefrontProductParams } from "../../domain/storefront-product"
import { mapStorefrontCatalogProduct } from "../../infrastructure/mappers/storefront-product-mapper"
import { StorefrontProductNotFoundError } from "../../domain/errors"
import { getStorefrontBaseUrl } from "./storefront-base-url"
import type { StorefrontCatalogProductSource } from "../../infrastructure/prisma/storefront-product-query-builders"

/* ============================================================================
 * Get Storefront Product Use Case
 * ============================================================================ */

export class GetStorefrontProductUseCase {
  constructor(private readonly repository: GetStorefrontProductRepository) {}

  async execute(params: GetStorefrontProductParams): Promise<GetStorefrontProductResponse> {
    const { id } = params
    const baseUrl = getStorefrontBaseUrl()

    const catalogProduct = await this.repository.getById(id)

    if (!catalogProduct) {
      throw new StorefrontProductNotFoundError(id)
    }

    const catalogProductRecord = catalogProduct as {
      id: string
      compatibilities?: Array<{ compatibleProduct: StorefrontCatalogProductSource }>
      compatibleBy?: Array<{ product: StorefrontCatalogProductSource }>
    } & StorefrontCatalogProductSource
    const relatedProducts = [
      ...(catalogProductRecord.compatibilities ?? []).map(({ compatibleProduct }) => compatibleProduct),
      ...(catalogProductRecord.compatibleBy ?? []).map(({ product }) => product),
    ]
    const seenProductIds = new Set<string>()
    const compatibleProducts = relatedProducts
      .filter((product) => {
        if (
          product.id === id ||
          !product.active ||
          !product.category.active ||
          seenProductIds.has(product.id)
        ) {
          return false
        }
        seenProductIds.add(product.id)
        return true
      })
      .map((product) => mapStorefrontCatalogProduct(product, baseUrl))
    const mapped = mapStorefrontCatalogProduct(catalogProductRecord, baseUrl)
    return {
      data: { ...mapped, compatibleProducts },
    }
  }
}
