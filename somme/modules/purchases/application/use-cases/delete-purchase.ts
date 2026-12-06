import type { DeletePurchaseRepository } from "../ports/delete-purchase-repository"

export class DeletePurchaseUseCase {
  constructor(private readonly repository: DeletePurchaseRepository) {}

  async execute(id: string) {
    return this.repository.delete(id)
  }
}
