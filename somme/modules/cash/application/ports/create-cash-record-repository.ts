import type { CreateCashRecordInput } from "../../domain/create-cash-record"

export interface CreateCashRecordRepository {
  create(input: CreateCashRecordInput): Promise<unknown>
}
