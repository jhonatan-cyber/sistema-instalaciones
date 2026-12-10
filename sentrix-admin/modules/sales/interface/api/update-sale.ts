import type { UpdateSaleInput } from "../../domain/update-sale"
import { UpdateSaleUseCase } from "../../application/use-cases/update-sale"
import { PrismaUpdateSaleRepository } from "../../infrastructure/prisma/prisma-update-sale-repository"

type SalesDbClient = ConstructorParameters<typeof PrismaUpdateSaleRepository>[0]

export async function updateSaleWithPrisma(
  prisma: SalesDbClient,
  input: UpdateSaleInput,
) {
  const repository = new PrismaUpdateSaleRepository(prisma)
  const useCase = new UpdateSaleUseCase(repository)

  return useCase.execute(input)
}
