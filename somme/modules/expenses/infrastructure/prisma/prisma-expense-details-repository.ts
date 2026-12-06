import type { PrismaClient } from "@prisma/client"
import type { ExpenseDetailsRepository } from "../../application/ports/expense-details-repository"
import { presentExpense } from "../../interface/presenters/expense-response"

export class PrismaExpenseDetailsRepository implements ExpenseDetailsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getById(id: string) {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
      include: {
        responsible: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    return expense ? presentExpense(expense) : null
  }
}
