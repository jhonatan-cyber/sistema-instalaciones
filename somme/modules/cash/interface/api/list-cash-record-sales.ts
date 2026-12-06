import { ListCashRecordSalesUseCase } from "../../application/use-cases/list-cash-record-sales"
import { PrismaCashRecordSalesQueryRepository } from "../../infrastructure/prisma/prisma-cash-record-sales-query-repository"

type CashDbClient = ConstructorParameters<typeof PrismaCashRecordSalesQueryRepository>[0]

export async function listCashRecordSalesWithPrisma(
  prisma: CashDbClient,
  cashRecordId: string,
) {
  const repository = new PrismaCashRecordSalesQueryRepository(prisma)
  const useCase = new ListCashRecordSalesUseCase(repository)

  return useCase.execute(cashRecordId)
}
