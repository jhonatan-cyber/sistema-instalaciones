import {
  assertValidRegisterSaleRefundInput,
  type RegisterSaleRefundInput,
} from "../../domain/refund-sale"
import type { RegisterSaleRefundRepository } from "../ports/register-sale-refund-repository"

export class RegisterSaleRefundUseCase {
  constructor(private readonly repository: RegisterSaleRefundRepository) {}

  async execute(input: RegisterSaleRefundInput) {
    assertValidRegisterSaleRefundInput(input)
    return this.repository.register(input)
  }
}
