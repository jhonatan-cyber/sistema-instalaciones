import type { ReportsInventoryFilters } from "../../application/ports/reports-inventory-query-repository"
import { GetReportsInventoryUseCase } from "../../application/use-cases/get-reports-inventory"
import { PrismaReportsInventoryQueryRepository } from "../../infrastructure/prisma/prisma-reports-inventory-query-repository"
import { presentReportsInventory } from "../presenters/reports-presenters"

type ReportsDbClient = ConstructorParameters<typeof PrismaReportsInventoryQueryRepository>[0]

export async function getReportsInventoryWithPrisma(
  prisma: ReportsDbClient,
  filters: ReportsInventoryFilters,
) {
  const repository = new PrismaReportsInventoryQueryRepository(prisma)
  const useCase = new GetReportsInventoryUseCase(repository)

  return presentReportsInventory(await useCase.execute(filters))
}
