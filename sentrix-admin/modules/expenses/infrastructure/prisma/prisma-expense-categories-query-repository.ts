import type { PrismaClient } from "@prisma/client"
import type { ExpenseCategoriesQueryRepository } from "../../application/ports/expense-categories-query-repository"

export class PrismaExpenseCategoriesQueryRepository
  implements ExpenseCategoriesQueryRepository
{
  constructor(private readonly prisma: PrismaClient) {}

  async list() {
    const categories = await this.prisma.expense.findMany({
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    })

    return categories
      .map((item) => item.category)
      .filter((value): value is string => Boolean(value))
  }
}
