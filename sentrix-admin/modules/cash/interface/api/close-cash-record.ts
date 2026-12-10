import type { CloseCashRecordInput } from "../../domain/close-cash-record"
import { CloseCashRecordUseCase } from "../../application/use-cases/close-cash-record"
import { PrismaCloseCashRecordRepository } from "../../infrastructure/prisma/prisma-close-cash-record-repository"

type CashDbClient = ConstructorParameters<typeof PrismaCloseCashRecordRepository>[0]

export async function closeCashRecordWithPrisma(
  prisma: CashDbClient,
  input: CloseCashRecordInput,
) {
  const repository = new PrismaCloseCashRecordRepository(prisma)
  const useCase = new CloseCashRecordUseCase(repository)

  return useCase.execute(input)
}

export async function previewCashRecordClosureWithPrisma(
  prisma: CashDbClient,
  cashRecordId: string,
  finalCashCount = 0,
) {
  const repository = new PrismaCloseCashRecordRepository(prisma)
  return repository.preview(cashRecordId, finalCashCount)
}
