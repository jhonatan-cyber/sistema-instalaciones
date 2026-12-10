import { DeletePurchaseUseCase } from "../../application/use-cases/delete-purchase"
import { PrismaDeletePurchaseRepository } from "../../infrastructure/prisma/prisma-delete-purchase-repository"

type PurchasesDbClient = ConstructorParameters<typeof PrismaDeletePurchaseRepository>[0]

export async function deletePurchaseWithPrisma(
  prisma: PurchasesDbClient,
  id: string,
) {
  const repository = new PrismaDeletePurchaseRepository(prisma)
  const useCase = new DeletePurchaseUseCase(repository)

  return useCase.execute(id)
}
