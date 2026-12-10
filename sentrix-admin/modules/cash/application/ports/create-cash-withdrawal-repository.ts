import type { CreateCashWithdrawalInput } from "../../domain/create-cash-withdrawal"

export interface CreateCashWithdrawalRepository {
  create(input: CreateCashWithdrawalInput): Promise<unknown>
}