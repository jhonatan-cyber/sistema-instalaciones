// GetProductStatsUseCase - Retrieves product statistics

import type { IProductStatsRepository } from "../ports/IProductStatsRepository"
import type { ProductStatsDTO } from "../dto/ProductDTO"

export class GetProductStatsUseCase {
  constructor(private readonly statsRepository: IProductStatsRepository) {}

  async execute(): Promise<ProductStatsDTO> {
    return this.statsRepository.getStats()
  }
}