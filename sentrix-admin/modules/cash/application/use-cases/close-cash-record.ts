import {
  assertValidCloseCashRecordInput,
  type CloseCashRecordInput,
} from "../../domain/close-cash-record"
import type { CloseCashRecordRepository } from "../ports/close-cash-record-repository"

export class CloseCashRecordUseCase {
  constructor(private readonly repository: CloseCashRecordRepository) {}

  async execute(input: CloseCashRecordInput) {
    assertValidCloseCashRecordInput(input)
    return this.repository.close(input)
  }
}
