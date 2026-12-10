import {
  assertValidUpdateCashRecordInput,
  type UpdateCashRecordInput,
} from "../../domain/update-cash-record"
import type { UpdateCashRecordRepository } from "../ports/update-cash-record-repository"

export class UpdateCashRecordUseCase {
  constructor(private readonly repository: UpdateCashRecordRepository) {}

  async execute(input: UpdateCashRecordInput) {
    assertValidUpdateCashRecordInput(input)
    return this.repository.update(input)
  }
}
