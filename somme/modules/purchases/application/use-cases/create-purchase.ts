import {
  assertValidCreatePurchaseInput,
  type CreatePurchaseInput,
} from "../../domain/create-purchase"
import type { CreatePurchaseRepository } from "../ports/create-purchase-repository"

export class CreatePurchaseUseCase {
  constructor(private readonly repository: CreatePurchaseRepository) {}

  async execute(input: CreatePurchaseInput) {
    assertValidCreatePurchaseInput(input)
    return this.repository.create(input)
  }
}
