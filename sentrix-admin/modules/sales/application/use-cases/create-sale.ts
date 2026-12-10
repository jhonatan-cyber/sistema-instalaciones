import {
  assertValidCreateSaleInput,
  type CreateSaleInput,
} from "../../domain/create-sale"
import type { CreateSaleRepository } from "../ports/create-sale-repository"

export class CreateSaleUseCase {
  constructor(private readonly repository: CreateSaleRepository) {}

  async execute(input: CreateSaleInput) {
    assertValidCreateSaleInput(input)
    return this.repository.create(input)
  }
}
