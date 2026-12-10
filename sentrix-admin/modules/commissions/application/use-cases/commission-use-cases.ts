import {
  CommissionSaleNotFoundError,
  CommissionUserNotFoundError,
  parseCommissionCreateInput,
} from "../../domain/commission"
import type {
  CommissionCreateResult,
  CommissionListParams,
  CommissionResponse,
  CommissionRelationChecksRepository,
  CreateCommissionRepository,
  ListCommissionsRepository,
} from "../ports/commission-repository"

export class ListCommissionsUseCase {
  constructor(private readonly repository: ListCommissionsRepository) {}

  async execute(params: CommissionListParams): Promise<CommissionResponse[]> {
    return this.repository.list(params)
  }
}

export class CreateCommissionUseCase {
  constructor(
    private readonly repository: CreateCommissionRepository,
    private readonly relationChecksRepository: CommissionRelationChecksRepository,
  ) {}

  async execute(input: unknown): Promise<CommissionCreateResult> {
    const validatedInput = parseCommissionCreateInput(input)

    const saleExists = await this.relationChecksRepository.saleExists(validatedInput.saleId)
    if (!saleExists) {
      throw new CommissionSaleNotFoundError()
    }

    const userExists = await this.relationChecksRepository.userExists(validatedInput.userId)
    if (!userExists) {
      throw new CommissionUserNotFoundError()
    }

    const commission = await this.repository.create(validatedInput)

    return {
      success: true,
      commission,
      message: "Comisi\u00f3n registrada exitosamente",
    }
  }
}
