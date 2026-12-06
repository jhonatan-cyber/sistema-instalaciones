import type { CloseCashRecordInput } from "../../domain/close-cash-record"

export interface CloseCashRecordRepository {
  close(input: CloseCashRecordInput): Promise<unknown>
}
