import type { ProductCatalogQueryRepository } from "../ports/product-catalog-repository"

export class ListProductCatalogUseCase {
  constructor(private readonly repository: ProductCatalogQueryRepository) {}

  async execute(params: { search?: string; limit?: number }) {
    return this.repository.list(params)
  }
}