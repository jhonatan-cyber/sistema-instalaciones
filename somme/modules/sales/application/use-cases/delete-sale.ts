import type { DeleteSaleRepository } from "../ports/delete-sale-repository"

export class DeleteSaleUseCase {
  constructor(private readonly repository: DeleteSaleRepository) {}

  async execute(id: string) {
    return this.repository.delete(id)
  }
}
