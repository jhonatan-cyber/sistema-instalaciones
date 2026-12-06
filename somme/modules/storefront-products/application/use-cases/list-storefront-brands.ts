import type {
  ListStorefrontBrandsRepository,
  ListStorefrontBrandsResponse,
} from "../ports/storefront-product-repository"
import { resolveStorefrontImageUrl } from "../../infrastructure/mappers/storefront-product-mapper"
import type { StorefrontBrandDto } from "../../domain/storefront-product"

export class ListStorefrontBrandsUseCase {
  constructor(private readonly repository: ListStorefrontBrandsRepository) {}

  async execute(baseUrl: string): Promise<ListStorefrontBrandsResponse> {
    const brands = await this.repository.listBrands()

    const data = (brands as Array<{
      id: string
      name: string
      logo: string | null
      active: boolean
    }>).map<StorefrontBrandDto>((brand) => ({
      id: brand.id,
      name: brand.name,
      logo: resolveStorefrontImageUrl(brand.logo, baseUrl),
      active: brand.active,
    }))

    return {
      data,
      count: data.length,
    }
  }
}
