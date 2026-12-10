import { DeleteExpenseUseCase } from "../../application/use-cases/delete-expense"
import { PrismaDeleteExpenseRepository } from "../../infrastructure/prisma/prisma-delete-expense-repository"

type ExpensesDbClient = ConstructorParameters<typeof PrismaDeleteExpenseRepository>[0]

export async function deleteExpenseWithPrisma(prisma: ExpensesDbClient, id: string) {
  const repository = new PrismaDeleteExpenseRepository(prisma)
  const useCase = new DeleteExpenseUseCase(repository)

  return useCase.execute(id)
}
