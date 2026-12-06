import { PurchaseDomainError } from "../../domain/errors"
import type { PurchaseDetailsRepository } from "../ports/purchase-details-repository"

export class GetPurchaseUseCase {
  constructor(private readonly repository: PurchaseDetailsRepository) {}

  async execute(id: string) {
    const purchase = await this.repository.getById(id)

    if (!purchase) {
      throw new PurchaseDomainError("Compra no encontrada", 404)
    }

    return purchase
  }
}
