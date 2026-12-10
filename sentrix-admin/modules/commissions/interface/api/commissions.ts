import type {
  CommissionCreateResult,
  CommissionListParams,
  CommissionResponse,
} from "../../application/ports/commission-repository"
import {
  CreateCommissionUseCase,
  ListCommissionsUseCase,
} from "../../application/use-cases/commission-use-cases"
import { PrismaCommissionRepository } from "../../infrastructure/prisma/prisma-commission-repository"

const repository = new PrismaCommissionRepository()

const listUseCase = new ListCommissionsUseCase(repository)
const createUseCase = new CreateCommissionUseCase(repository, repository)

export function buildCommissionListParams(searchParams: URLSearchParams): CommissionListParams {
  return {
    userId: searchParams.get("userId") || undefined,
    type: searchParams.get("type") || undefined,
    status: searchParams.get("status") || undefined,
  }
}

export async function listCommissionsWithPrisma(
  params: CommissionListParams,
): Promise<CommissionResponse[]> {
  return listUseCase.execute(params)
}

export async function createCommissionFromUnknownWithPrisma(
  input: unknown,
): Promise<CommissionCreateResult> {
  return createUseCase.execute(input)
}
