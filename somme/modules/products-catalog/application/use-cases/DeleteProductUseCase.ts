// DeleteProductUseCase - Deletes a product by ID

import type { IProductRepository } from "../ports/ProductRepository"

export class DeleteProductUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(id: string): Promise<void> {
    // Check if product exists
    const existing = await this.productRepository.getById(id)
    if (!existing) {
      throw new Error(`Product with id '${id}' not found`)
    }

    await this.productRepository.delete(id)
  }
}