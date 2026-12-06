import type { ReportsFinancialFilters } from "../../application/ports/reports-financial-query-repository"
import { GetReportsFinancialUseCase } from "../../application/use-cases/get-reports-financial"
import { PrismaReportsFinancialQueryRepository } from "../../infrastructure/prisma/prisma-reports-financial-query-repository"
import { presentReportsFinancial } from "../presenters/reports-presenters"

type ReportsDbClient = ConstructorParameters<typeof PrismaReportsFinancialQueryRepository>[0]

export async function getReportsFinancialWithPrisma(
  prisma: ReportsDbClient,
  filters: ReportsFinancialFilters,
) {
  const repository = new PrismaReportsFinancialQueryRepository(prisma)
  const useCase = new GetReportsFinancialUseCase(repository)

  return presentReportsFinancial(await useCase.execute(filters))
}
