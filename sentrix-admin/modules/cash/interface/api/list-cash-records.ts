import type { ListCashRecordsFilters } from "../../application/ports/cash-record-query-repository"
import { ListCashRecordsUseCase } from "../../application/use-cases/list-cash-records"
import { PrismaCashRecordQueryRepository } from "../../infrastructure/prisma/prisma-cash-record-query-repository"

type CashDbClient = ConstructorParameters<typeof PrismaCashRecordQueryRepository>[0]

export async function listCashRecordsWithPrisma(
  prisma: CashDbClient,
  filters: ListCashRecordsFilters,
) {
  const repository = new PrismaCashRecordQueryRepository(prisma)
  const useCase = new ListCashRecordsUseCase(repository)

  return useCase.execute(filters)
}
