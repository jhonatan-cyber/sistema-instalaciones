import type { ReportsAnalyticsFilters } from "../../application/ports/reports-analytics-query-repository"
import { GetReportsAnalyticsUseCase } from "../../application/use-cases/get-reports-analytics"
import { PrismaReportsAnalyticsQueryRepository } from "../../infrastructure/prisma/prisma-reports-analytics-query-repository"
import { presentReportsAnalytics } from "../presenters/reports-presenters"

type ReportsDbClient = ConstructorParameters<typeof PrismaReportsAnalyticsQueryRepository>[0]

export async function getReportsAnalyticsWithPrisma(
  prisma: ReportsDbClient,
  filters: ReportsAnalyticsFilters,
) {
  const repository = new PrismaReportsAnalyticsQueryRepository(prisma)
  const useCase = new GetReportsAnalyticsUseCase(repository)

  return presentReportsAnalytics(await useCase.execute(filters))
}
