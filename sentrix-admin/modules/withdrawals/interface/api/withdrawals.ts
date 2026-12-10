import {
  ListWithdrawalsUseCase,
  CreateWithdrawalUseCase,
  UpdateWithdrawalUseCase,
} from "../../application/use-cases/withdrawal-use-cases"
import {
  PrismaWithdrawalQueryRepository,
  PrismaCreateWithdrawalRepository,
  PrismaUpdateWithdrawalRepository,
} from "../../infrastructure/prisma/prisma-withdrawal-repository"

const queryRepository = new PrismaWithdrawalQueryRepository()
const createRepository = new PrismaCreateWithdrawalRepository()
const updateRepository = new PrismaUpdateWithdrawalRepository()

const listWithdrawalsUseCase = new ListWithdrawalsUseCase(queryRepository)
const createWithdrawalUseCase = new CreateWithdrawalUseCase(createRepository)
const updateWithdrawalUseCase = new UpdateWithdrawalUseCase(updateRepository)

export async function listWithdrawalsWithPrisma(params: { page?: number; limit?: number }) {
  return listWithdrawalsUseCase.execute(params)
}

export async function createWithdrawalWithPrisma(input: unknown) {
  return createWithdrawalUseCase.execute(input)
}

export async function updateWithdrawalWithPrisma(id: string, input: unknown) {
  return updateWithdrawalUseCase.execute(id, input)
}