import type { RegisterSaleRefundInput } from "../../domain/refund-sale"

export interface RegisterSaleRefundRepository {
  register(input: RegisterSaleRefundInput): Promise<unknown>
}
