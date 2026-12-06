import {
  assertValidWithdrawalInput,
  CreateWithdrawalInput,
  UpdateWithdrawalInput,
  isWithdrawalDomainError,
  WithdrawalDomainError,
} from "../../domain/withdrawal"
import type {
  CreateWithdrawalRepository,
  UpdateWithdrawalRepository,
  WithdrawalQueryRepository,
  WithdrawalListResponse,
  WithdrawalResponse,
} from "../ports/withdrawal-repository"

export class ListWithdrawalsUseCase {
  constructor(private readonly repository: WithdrawalQueryRepository) {}

  async execute(params: { page?: number; limit?: number }): Promise<WithdrawalListResponse> {
    return this.repository.list(params)
  }
}

export class CreateWithdrawalUseCase {
  constructor(private readonly repository: CreateWithdrawalRepository) {}

  async execute(input: unknown): Promise<WithdrawalResponse> {
    try {
      assertValidWithdrawalInput(input)
    } catch (error) {
      if (isWithdrawalDomainError(error)) {
        throw error
      }
      throw new WithdrawalDomainError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.create(input as CreateWithdrawalInput)
  }
}

export class UpdateWithdrawalUseCase {
  constructor(private readonly repository: UpdateWithdrawalRepository) {}

  async execute(id: string, input: unknown): Promise<WithdrawalResponse> {
    return this.repository.update(id, input as UpdateWithdrawalInput)
  }
}