import type { GetOpenCashRecordFilters } from "../../application/ports/open-cash-record-query-repository"
import { GetOpenCashRecordUseCase } from "../../application/use-cases/get-open-cash-record"
import { PrismaOpenCashRecordQueryRepository } from "../../infrastructure/prisma/prisma-open-cash-record-query-repository"

type CashDbClient = ConstructorParameters<typeof PrismaOpenCashRecordQueryRepository>[0]

export async function getOpenCashRecordWithPrisma(
  prisma: CashDbClient,
  filters: GetOpenCashRecordFilters,
) {
  const repository = new PrismaOpenCashRecordQueryRepository(prisma)
  const useCase = new GetOpenCashRecordUseCase(repository)

  return useCase.execute(filters)
}
