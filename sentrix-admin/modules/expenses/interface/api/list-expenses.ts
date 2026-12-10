import type { ListExpensesFilters } from "../../application/ports/expenses-query-repository"
import { ListExpensesUseCase } from "../../application/use-cases/list-expenses"
import { PrismaExpensesQueryRepository } from "../../infrastructure/prisma/prisma-expenses-query-repository"

type ExpensesDbClient = ConstructorParameters<typeof PrismaExpensesQueryRepository>[0]

export async function listExpensesWithPrisma(
  prisma: ExpensesDbClient,
  filters: ListExpensesFilters,
) {
  const repository = new PrismaExpensesQueryRepository(prisma)
  const useCase = new ListExpensesUseCase(repository)

  return useCase.execute(filters)
}
