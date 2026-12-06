import type { CreateCashWithdrawalInput } from "../../domain/create-cash-withdrawal"
import { CreateCashWithdrawalUseCase } from "../../application/use-cases/create-cash-withdrawal"
import { PrismaCreateCashWithdrawalRepository } from "../../infrastructure/prisma/prisma-create-cash-withdrawal-repository"

type CashDbClient = ConstructorParameters<typeof PrismaCreateCashWithdrawalRepository>[0]

export async function createCashWithdrawalWithPrisma(
  prisma: CashDbClient,
  input: CreateCashWithdrawalInput,
) {
  const repository = new PrismaCreateCashWithdrawalRepository(prisma)
  const useCase = new CreateCashWithdrawalUseCase(repository)

  return useCase.execute(input)
}