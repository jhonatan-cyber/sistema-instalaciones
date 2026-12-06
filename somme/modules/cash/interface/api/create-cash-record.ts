import type { CreateCashRecordInput } from "../../domain/create-cash-record"
import { CreateCashRecordUseCase } from "../../application/use-cases/create-cash-record"
import { PrismaCreateCashRecordRepository } from "../../infrastructure/prisma/prisma-create-cash-record-repository"

type CashDbClient = ConstructorParameters<typeof PrismaCreateCashRecordRepository>[0]

export async function createCashRecordWithPrisma(
  prisma: CashDbClient,
  input: CreateCashRecordInput,
) {
  const repository = new PrismaCreateCashRecordRepository(prisma)
  const useCase = new CreateCashRecordUseCase(repository)

  return useCase.execute(input)
}
