import type { RegisterSaleRefundInput } from "../../domain/refund-sale"
import { RegisterSaleRefundUseCase } from "../../application/use-cases/register-sale-refund"
import { PrismaRegisterSaleRefundRepository } from "../../infrastructure/prisma/prisma-register-sale-refund-repository"

type SalesDbClient = ConstructorParameters<typeof PrismaRegisterSaleRefundRepository>[0]

export async function registerSaleRefundWithPrisma(
  prisma: SalesDbClient,
  input: RegisterSaleRefundInput,
) {
  const repository = new PrismaRegisterSaleRefundRepository(prisma)
  const useCase = new RegisterSaleRefundUseCase(repository)

  return useCase.execute(input)
}
