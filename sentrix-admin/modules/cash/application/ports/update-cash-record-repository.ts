import type { UpdateCashRecordInput } from "../../domain/update-cash-record"

export interface UpdateCashRecordRepository {
  update(input: UpdateCashRecordInput): Promise<unknown>
}
