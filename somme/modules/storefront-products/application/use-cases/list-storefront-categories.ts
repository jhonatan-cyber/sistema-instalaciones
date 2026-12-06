import type {
  ListStorefrontCategoriesRepository,
  ListStorefrontCategoriesResponse,
} from "../ports/storefront-product-repository"
import type { StorefrontCategoryTreeDto } from "../../domain/storefront-product"

export class ListStorefrontCategoriesUseCase {
  constructor(private readonly repository: ListStorefrontCategoriesRepository) {}

  async execute(): Promise<ListStorefrontCategoriesResponse> {
    const categories = await this.repository.listCategories()

    return {
      data: categories as StorefrontCategoryTreeDto[],
      count: categories.length,
    }
  }
}
