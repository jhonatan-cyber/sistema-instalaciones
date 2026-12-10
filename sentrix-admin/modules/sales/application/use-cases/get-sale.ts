import { SalesDomainError } from "../../domain/errors"
import type { SaleDetailsRepository } from "../ports/sale-details-repository"

export class GetSaleUseCase {
  constructor(private readonly repository: SaleDetailsRepository) {}

  async execute(id: string) {
    const sale = await this.repository.getById(id)

    if (!sale) {
      throw new SalesDomainError("Venta no encontrada", 404)
    }

    return sale
  }
}
