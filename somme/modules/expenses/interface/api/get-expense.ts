import { GetExpenseUseCase } from "../../application/use-cases/get-expense"
import { PrismaExpenseDetailsRepository } from "../../infrastructure/prisma/prisma-expense-details-repository"

type ExpensesDbClient = ConstructorParameters<typeof PrismaExpenseDetailsRepository>[0]

export async function getExpenseWithPrisma(prisma: ExpensesDbClient, id: string) {
  const repository = new PrismaExpenseDetailsRepository(prisma)
  const useCase = new GetExpenseUseCase(repository)

  return useCase.execute(id)
}
