import type { DashboardFinancialFilters } from "../../application/ports/dashboard-financial-query-repository"
import { GetDashboardFinancialSummaryUseCase } from "../../application/use-cases/get-dashboard-financial-summary"
import { PrismaDashboardFinancialQueryRepository } from "../../infrastructure/prisma/prisma-dashboard-financial-query-repository"
import { presentDashboardFinancialSummary } from "../presenters/reports-presenters"

type ReportsDbClient = ConstructorParameters<typeof PrismaDashboardFinancialQueryRepository>[0]

export async function getDashboardFinancialSummaryWithPrisma(
  prisma: ReportsDbClient,
  filters: DashboardFinancialFilters,
) {
  const repository = new PrismaDashboardFinancialQueryRepository(prisma)
  const useCase = new GetDashboardFinancialSummaryUseCase(repository)

  return presentDashboardFinancialSummary(await useCase.execute(filters))
}
