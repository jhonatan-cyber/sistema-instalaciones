import type { CreatePurchaseInput } from "../../domain/create-purchase"
import { UpdatePurchaseUseCase } from "../../application/use-cases/update-purchase"
import { PrismaUpdatePurchaseRepository } from "../../infrastructure/prisma/prisma-update-purchase-repository"

type PurchasesDbClient = ConstructorParameters<typeof PrismaUpdatePurchaseRepository>[0]

export async function updatePurchaseWithPrisma(
  prisma: PurchasesDbClient,
  id: string,
  input: CreatePurchaseInput,
) {
  const repository = new PrismaUpdatePurchaseRepository(prisma)
  const useCase = new UpdatePurchaseUseCase(repository)

  return useCase.execute(id, input)
}
