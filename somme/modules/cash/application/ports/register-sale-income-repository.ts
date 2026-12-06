import type { RegisterSaleIncomeInput } from "../../domain/cash-income"

export interface RegisterSaleIncomeRepository {
  register(input: RegisterSaleIncomeInput & { cashRecordId: string }): Promise<void>
}
