import type { CreateSaleInput } from "../../domain/create-sale"

export interface CreateSaleRepository {
  create(input: CreateSaleInput): Promise<unknown>
}
