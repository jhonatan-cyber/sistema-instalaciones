import { UpdateSaleInstallationUseCase } from "../../application/use-cases/update-sale-installation"
import { PrismaUpdateSaleInstallationRepository } from "../../infrastructure/prisma/prisma-update-sale-installation-repository"

type SalesDbClient = ConstructorParameters<typeof PrismaUpdateSaleInstallationRepository>[0]

export async function updateSaleInstallationWithPrisma(
  prisma: SalesDbClient,
  input: { saleId: string; status: string },
) {
  const repository = new PrismaUpdateSaleInstallationRepository(prisma)
  const useCase = new UpdateSaleInstallationUseCase(repository)

  return useCase.execute(input)
}
