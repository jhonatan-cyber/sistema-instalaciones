import type { ReportsSalesFilters } from "../../application/ports/reports-sales-query-repository"
import { GetReportsSalesUseCase } from "../../application/use-cases/get-reports-sales"
import { PrismaReportsSalesQueryRepository } from "../../infrastructure/prisma/prisma-reports-sales-query-repository"
import { presentReportsSales } from "../presenters/reports-presenters"

type ReportsDbClient = ConstructorParameters<typeof PrismaReportsSalesQueryRepository>[0]

export async function getReportsSalesWithPrisma(
  prisma: ReportsDbClient,
  filters: ReportsSalesFilters,
) {
  const repository = new PrismaReportsSalesQueryRepository(prisma)
  const useCase = new GetReportsSalesUseCase(repository)

  return presentReportsSales(await useCase.execute(filters))
}
