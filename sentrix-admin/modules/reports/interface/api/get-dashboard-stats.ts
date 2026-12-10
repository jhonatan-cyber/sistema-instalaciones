import { GetDashboardStatsUseCase } from "../../application/use-cases/get-dashboard-stats"
import { PrismaDashboardStatsQueryRepository } from "../../infrastructure/prisma/prisma-dashboard-stats-query-repository"
import { presentDashboardStats } from "../presenters/reports-presenters"

type ReportsDbClient = ConstructorParameters<typeof PrismaDashboardStatsQueryRepository>[0]

export async function getDashboardStatsWithPrisma(
  prisma: ReportsDbClient,
  branchId?: string,
) {
  const repository = new PrismaDashboardStatsQueryRepository(prisma)
  const useCase = new GetDashboardStatsUseCase(repository)

  return presentDashboardStats(await useCase.execute(branchId))
}
