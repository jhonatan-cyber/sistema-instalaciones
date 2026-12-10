import {
  assertValidCashWithdrawalInput,
  type CreateCashWithdrawalInput,
} from "../../domain/create-cash-withdrawal"
import type { CreateCashWithdrawalRepository } from "../ports/create-cash-withdrawal-repository"

export class CreateCashWithdrawalUseCase {
  constructor(private readonly repository: CreateCashWithdrawalRepository) {}

  async execute(input: CreateCashWithdrawalInput) {
    assertValidCashWithdrawalInput(input)
    return this.repository.create(input)
  }
}