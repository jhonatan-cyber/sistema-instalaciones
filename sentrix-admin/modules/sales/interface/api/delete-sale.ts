import { DeleteSaleUseCase } from "../../application/use-cases/delete-sale"
import { PrismaDeleteSaleRepository } from "../../infrastructure/prisma/prisma-delete-sale-repository"

type SalesDbClient = ConstructorParameters<typeof PrismaDeleteSaleRepository>[0]

export async function deleteSaleWithPrisma(prisma: SalesDbClient, id: string) {
  const repository = new PrismaDeleteSaleRepository(prisma)
  const useCase = new DeleteSaleUseCase(repository)

  return useCase.execute(id)
}
