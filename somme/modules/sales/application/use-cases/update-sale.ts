import {
  assertValidUpdateSaleInput,
  type UpdateSaleInput,
} from "../../domain/update-sale"
import type { PartialUpdateSaleRepository } from "../ports/update-sale-repository"

export class UpdateSaleUseCase {
  constructor(private readonly repository: PartialUpdateSaleRepository) {}

  async execute(input: UpdateSaleInput) {
    assertValidUpdateSaleInput(input)
    return this.repository.update(input)
  }
}
