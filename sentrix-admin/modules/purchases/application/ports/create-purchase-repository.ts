import type { CreatePurchaseInput } from "../../domain/create-purchase"

export interface CreatePurchaseRepository {
  create(input: CreatePurchaseInput): Promise<unknown>
}
