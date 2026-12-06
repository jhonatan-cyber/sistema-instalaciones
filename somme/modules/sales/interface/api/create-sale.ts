import type { CreateSaleInput } from "../../domain/create-sale"
import { CreateSaleUseCase } from "../../application/use-cases/create-sale"
import { PrismaCreateSaleRepository } from "../../infrastructure/prisma/prisma-create-sale-repository"

type SalesDbClient = ConstructorParameters<typeof PrismaCreateSaleRepository>[0]

export async function createSaleWithPrisma(
  prisma: SalesDbClient,
  input: CreateSaleInput,
) {
  const repository = new PrismaCreateSaleRepository(prisma)
  const useCase = new CreateSaleUseCase(repository)

  return useCase.execute(input)
}
