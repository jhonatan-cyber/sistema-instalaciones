import type { ExpenseInput } from "../../domain/expense"
import { CreateExpenseUseCase } from "../../application/use-cases/create-expense"
import { PrismaCreateExpenseRepository } from "../../infrastructure/prisma/prisma-create-expense-repository"

type ExpensesDbClient = ConstructorParameters<typeof PrismaCreateExpenseRepository>[0]

export async function createExpenseWithPrisma(
  prisma: ExpensesDbClient,
  input: ExpenseInput,
) {
  const repository = new PrismaCreateExpenseRepository(prisma)
  const useCase = new CreateExpenseUseCase(repository)

  return useCase.execute(input)
}
