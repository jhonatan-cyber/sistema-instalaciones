import { GetAdaptiveDashboardUseCase } from "../../application/use-cases/get-adaptive-dashboard"
import { PrismaAdaptiveDashboardQueryRepository } from "../../infrastructure/prisma/prisma-adaptive-dashboard-query-repository"
import { presentAdaptiveDashboard } from "../presenters/reports-presenters"

type ReportsDbClient = ConstructorParameters<typeof PrismaAdaptiveDashboardQueryRepository>[0]

export async function getAdaptiveDashboardWithPrisma(
  prisma: ReportsDbClient,
  input: { modules?: string[]; userId?: string | null },
) {
  const repository = new PrismaAdaptiveDashboardQueryRepository(prisma)
  const useCase = new GetAdaptiveDashboardUseCase(repository)

  return presentAdaptiveDashboard(await useCase.execute(input))
}
