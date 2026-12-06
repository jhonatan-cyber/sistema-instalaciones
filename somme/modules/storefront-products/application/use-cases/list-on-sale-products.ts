/**
 * List On-Sale Products Use Case
 * Application layer use case for fetching on-sale products
 */

import type {
  ListOnSaleProductsRepository,
  ListOnSaleProductsResponse,
} from "../ports/storefront-product-repository"
import { buildOnSaleProductWhere } from "../../infrastructure/prisma/storefront-product-query-builders"
import { mapStorefrontCatalogProducts, deduplicateOnSaleProducts } from "../../infrastructure/mappers/storefront-product-mapper"
import { getStorefrontBaseUrl } from "./storefront-base-url"

/* ============================================================================
 * List On-Sale Products Use Case
 * ============================================================================ */

export class ListOnSaleProductsUseCase {
  constructor(private readonly repository: ListOnSaleProductsRepository) {}

  async execute(): Promise<ListOnSaleProductsResponse> {
    const baseUrl = getStorefrontBaseUrl()

    // Get on-sale products from repository
    const rawProducts = await this.repository.listOnSale()

    // Deduplicate and map
    const mapped = deduplicateOnSaleProducts(rawProducts as Parameters<typeof deduplicateOnSaleProducts>[0], baseUrl)

    return {
      data: mapped,
      count: mapped.length,
    }
  }
}
