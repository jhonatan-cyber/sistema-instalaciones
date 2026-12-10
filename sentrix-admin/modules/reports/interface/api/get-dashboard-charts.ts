import { GetDashboardChartsUseCase } from "../../application/use-cases/get-dashboard-charts"
import { PrismaDashboardChartsQueryRepository } from "../../infrastructure/prisma/prisma-dashboard-charts-query-repository"
import { presentDashboardCharts } from "../presenters/reports-presenters"

type ReportsDbClient = ConstructorParameters<typeof PrismaDashboardChartsQueryRepository>[0]

export async function getDashboardChartsWithPrisma(
  prisma: ReportsDbClient,
  input: { period?: string | null },
) {
  const repository = new PrismaDashboardChartsQueryRepository(prisma)
  const useCase = new GetDashboardChartsUseCase(repository)

  return presentDashboardCharts(await useCase.execute(input))
}
