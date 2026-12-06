// ProductStatsRepository port - Interface for product statistics

import type { ProductStatsDTO } from "../dto/ProductDTO"

export interface IProductStatsRepository {
  getStats(): Promise<ProductStatsDTO>
}