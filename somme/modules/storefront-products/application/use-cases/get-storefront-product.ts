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

    const mapped = mapStorefrontCatalogProduct(catalogProduct as Parameters<typeof mapStorefrontCatalogProduct>[0], baseUrl)
    return {
      data: mapped,
    }
  }
}
