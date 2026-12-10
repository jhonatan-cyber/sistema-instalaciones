import type { UpdateCashRecordInput } from "../../domain/update-cash-record"
import { UpdateCashRecordUseCase } from "../../application/use-cases/update-cash-record"
import { PrismaUpdateCashRecordRepository } from "../../infrastructure/prisma/prisma-update-cash-record-repository"

type CashDbClient = ConstructorParameters<typeof PrismaUpdateCashRecordRepository>[0]

export async function updateCashRecordWithPrisma(
  prisma: CashDbClient,
  input: UpdateCashRecordInput,
) {
  const repository = new PrismaUpdateCashRecordRepository(prisma)
  const useCase = new UpdateCashRecordUseCase(repository)

  return useCase.execute(input)
}
