import type { ProductCatalogCommandRepository } from "../ports/product-catalog-repository"

export class UpdateProductPromotionUseCase {
  constructor(private readonly repository: ProductCatalogCommandRepository) {}

  async execute(params: {
    id: string
    onSale: boolean
    discountPercent?: number | null
    originalPrice?: number | null
    salePrice?: number
    saleEndDate?: Date | null
  }) {
    return this.repository.updatePromotion(params)
  }
}