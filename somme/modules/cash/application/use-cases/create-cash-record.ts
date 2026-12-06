import {
  assertValidCreateCashRecordInput,
  type CreateCashRecordInput,
} from "../../domain/create-cash-record"
import type { CreateCashRecordRepository } from "../ports/create-cash-record-repository"

export class CreateCashRecordUseCase {
  constructor(private readonly repository: CreateCashRecordRepository) {}

  async execute(input: CreateCashRecordInput) {
    assertValidCreateCashRecordInput(input)
    return this.repository.create(input)
  }
}
