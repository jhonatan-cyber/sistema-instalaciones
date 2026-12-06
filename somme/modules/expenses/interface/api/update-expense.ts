import type { ExpenseInput } from "../../domain/expense"
import { UpdateExpenseUseCase } from "../../application/use-cases/update-expense"
import { PrismaUpdateExpenseRepository } from "../../infrastructure/prisma/prisma-update-expense-repository"

type ExpensesDbClient = ConstructorParameters<typeof PrismaUpdateExpenseRepository>[0]

export async function updateExpenseWithPrisma(
  prisma: ExpensesDbClient,
  id: string,
  input: ExpenseInput,
) {
  const repository = new PrismaUpdateExpenseRepository(prisma)
  const useCase = new UpdateExpenseUseCase(repository)

  return useCase.execute(id, input)
}
