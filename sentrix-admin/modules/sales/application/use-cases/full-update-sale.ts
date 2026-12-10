import {
  assertValidFullUpdateSaleInput,
  type FullUpdateSaleInput,
} from "../../domain/update-sale"
import type { FullUpdateSaleRepository } from "../ports/update-sale-repository"

export class FullUpdateSaleUseCase {
  constructor(private readonly repository: FullUpdateSaleRepository) {}

  async execute(input: FullUpdateSaleInput) {
    assertValidFullUpdateSaleInput(input)
    return this.repository.updateFull(input)
  }
}
