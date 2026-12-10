import { ListExpenseCategoriesUseCase } from "../../application/use-cases/list-expense-categories"
import { PrismaExpenseCategoriesQueryRepository } from "../../infrastructure/prisma/prisma-expense-categories-query-repository"

type ExpensesDbClient = ConstructorParameters<typeof PrismaExpenseCategoriesQueryRepository>[0]

export async function listExpenseCategoriesWithPrisma(prisma: ExpensesDbClient) {
  const repository = new PrismaExpenseCategoriesQueryRepository(prisma)
  const useCase = new ListExpenseCategoriesUseCase(repository)

  return useCase.execute()
}
