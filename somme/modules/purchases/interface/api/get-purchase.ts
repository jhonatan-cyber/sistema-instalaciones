import { GetPurchaseUseCase } from "../../application/use-cases/get-purchase"
import { PrismaPurchaseDetailsRepository } from "../../infrastructure/prisma/prisma-purchase-details-repository"

type PurchasesDbClient = ConstructorParameters<typeof PrismaPurchaseDetailsRepository>[0]

export async function getPurchaseWithPrisma(prisma: PurchasesDbClient, id: string) {
  const repository = new PrismaPurchaseDetailsRepository(prisma)
  const useCase = new GetPurchaseUseCase(repository)

  return useCase.execute(id)
}
