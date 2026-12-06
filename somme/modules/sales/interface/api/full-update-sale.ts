import type { FullUpdateSaleInput } from "../../domain/update-sale"
import { FullUpdateSaleUseCase } from "../../application/use-cases/full-update-sale"
import { PrismaFullUpdateSaleRepository } from "../../infrastructure/prisma/prisma-full-update-sale-repository"

type SalesDbClient = ConstructorParameters<typeof PrismaFullUpdateSaleRepository>[0]

export async function fullUpdateSaleWithPrisma(
  prisma: SalesDbClient,
  input: FullUpdateSaleInput,
) {
  const repository = new PrismaFullUpdateSaleRepository(prisma)
  const useCase = new FullUpdateSaleUseCase(repository)

  return useCase.execute(input)
}