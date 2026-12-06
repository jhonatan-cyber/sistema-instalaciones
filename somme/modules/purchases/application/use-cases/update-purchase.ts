import {
  assertValidCreatePurchaseInput,
  type CreatePurchaseInput,
} from "../../domain/create-purchase"
import type { UpdatePurchaseRepository } from "../ports/update-purchase-repository"

export class UpdatePurchaseUseCase {
  constructor(private readonly repository: UpdatePurchaseRepository) {}

  async execute(id: string, input: CreatePurchaseInput) {
    assertValidCreatePurchaseInput(input)
    return this.repository.update(id, input)
  }
}
