import type { ListPurchasesFilters } from "../../application/ports/purchases-query-repository"
import { ListPurchasesUseCase } from "../../application/use-cases/list-purchases"
import { PrismaPurchasesQueryRepository } from "../../infrastructure/prisma/prisma-purchases-query-repository"

type PurchasesDbClient = ConstructorParameters<typeof PrismaPurchasesQueryRepository>[0]

export async function listPurchasesWithPrisma(
  prisma: PurchasesDbClient,
  filters: ListPurchasesFilters,
) {
  const repository = new PrismaPurchasesQueryRepository(prisma)
  const useCase = new ListPurchasesUseCase(repository)

  return useCase.execute(filters)
}
