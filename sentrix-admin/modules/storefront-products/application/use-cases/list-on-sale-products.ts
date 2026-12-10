




import type {
  ListOnSaleProductsRepository,
  ListOnSaleProductsResponse,
} from "../ports/storefront-product-repository"

import {  deduplicateOnSaleProducts } from "../../infrastructure/mappers/storefront-product-mapper"
import { getStorefrontBaseUrl } from "./storefront-base-url"





export class ListOnSaleProductsUseCase {
  constructor(private readonly repository: ListOnSaleProductsRepository) {}

  async execute(): Promise<ListOnSaleProductsResponse> {
    const baseUrl = getStorefrontBaseUrl()


    const rawProducts = await this.repository.listOnSale()


    const mapped = deduplicateOnSaleProducts(rawProducts as Parameters<typeof deduplicateOnSaleProducts>[0], baseUrl)

    return {
      data: mapped,
      count: mapped.length,
    }
  }
}
