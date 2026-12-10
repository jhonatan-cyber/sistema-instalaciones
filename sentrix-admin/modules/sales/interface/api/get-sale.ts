import { GetSaleUseCase } from "../../application/use-cases/get-sale"
import { PrismaSaleDetailsRepository } from "../../infrastructure/prisma/prisma-sale-details-repository"

type SalesDbClient = ConstructorParameters<typeof PrismaSaleDetailsRepository>[0]

export async function getSaleWithPrisma(prisma: SalesDbClient, id: string) {
  const repository = new PrismaSaleDetailsRepository(prisma)
  const useCase = new GetSaleUseCase(repository)

  return useCase.execute(id)
}
