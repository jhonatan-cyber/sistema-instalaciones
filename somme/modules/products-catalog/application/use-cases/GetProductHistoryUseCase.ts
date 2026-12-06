// GetProductHistoryUseCase - Retrieves product history (audit trail)

import type { IProductRepository } from "../ports/ProductRepository"
import type { ProductHistoryDTO } from "../dto/ProductDTO"

export class GetProductHistoryUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(id: string, limit = 80): Promise<ProductHistoryDTO[] | null> {
    const history = await this.productRepository.getHistory(id, limit)
    return history
  }
}