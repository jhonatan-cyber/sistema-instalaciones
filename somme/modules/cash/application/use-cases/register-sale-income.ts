import type { RegisterSaleIncomeInput } from "../../domain/cash-income"
import type { RegisterSaleIncomeRepository } from "../ports/register-sale-income-repository"

export class RegisterSaleIncomeUseCase {
  constructor(private readonly repository: RegisterSaleIncomeRepository) {}

  async execute(input: RegisterSaleIncomeInput & { cashRecordId: string }) {
    return this.repository.register(input)
  }
}
