import type { ListSalesFilters } from "../../application/ports/sales-query-repository"
import { ListSalesUseCase } from "../../application/use-cases/list-sales"
import { PrismaSalesQueryRepository } from "../../infrastructure/prisma/prisma-sales-query-repository"

type SalesDbClient = ConstructorParameters<typeof PrismaSalesQueryRepository>[0]

export async function listSalesWithPrisma(
  prisma: SalesDbClient,
  filters: ListSalesFilters,
) {
  const repository = new PrismaSalesQueryRepository(prisma)
  const useCase = new ListSalesUseCase(repository)

  return useCase.execute(filters)
}
