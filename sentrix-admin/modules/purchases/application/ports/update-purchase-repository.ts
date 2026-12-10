import type { CreatePurchaseInput } from "../../domain/create-purchase"

export interface UpdatePurchaseRepository {
  update(id: string, input: CreatePurchaseInput): Promise<unknown>
}
