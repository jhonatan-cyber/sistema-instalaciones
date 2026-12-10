import type { CreatePurchaseInput } from "../../domain/create-purchase"
import { CreatePurchaseUseCase } from "../../application/use-cases/create-purchase"
import { PrismaCreatePurchaseRepository } from "../../infrastructure/prisma/prisma-create-purchase-repository"

type PurchasesDbClient = ConstructorParameters<typeof PrismaCreatePurchaseRepository>[0]

export async function createPurchaseWithPrisma(
  prisma: PurchasesDbClient,
  input: CreatePurchaseInput,
) {
  const repository = new PrismaCreatePurchaseRepository(prisma)
  const useCase = new CreatePurchaseUseCase(repository)

  return useCase.execute(input)
}
