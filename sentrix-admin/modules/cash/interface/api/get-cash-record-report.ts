import { GetCashRecordReportUseCase } from "../../application/use-cases/get-cash-record-report"
import { PrismaCashRecordReportQueryRepository } from "../../infrastructure/prisma/prisma-cash-record-report-query-repository"

type CashDbClient = ConstructorParameters<typeof PrismaCashRecordReportQueryRepository>[0]

export async function getCashRecordReportWithPrisma(
  prisma: CashDbClient,
  cashRecordId: string,
) {
  const repository = new PrismaCashRecordReportQueryRepository(prisma)
  const useCase = new GetCashRecordReportUseCase(repository)

  return useCase.execute(cashRecordId)
}
