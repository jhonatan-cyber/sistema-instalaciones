import type { Prisma, PrismaClient } from "@prisma/client"
import { boliviaDateRange, todayBoliviaRange } from "@/lib/server/date-utils"
import type {
  ExpensesQueryRepository,
  ListExpensesFilters,
} from "../../application/ports/expenses-query-repository"
import { presentExpense } from "../../interface/presenters/expense-response"

export class PrismaExpensesQueryRepository implements ExpensesQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(filters: ListExpensesFilters) {
    const where: Prisma.ExpenseWhereInput = {}

    if (filters.search) {
      where.OR = [
        { description: { contains: filters.search, mode: "insensitive" } },
        { category: { contains: filters.search, mode: "insensitive" } },
        { notes: { contains: filters.search, mode: "insensitive" } },
      ]
    }

    if (filters.category && filters.category !== "all") {
      where.category = filters.category
    }

    if (filters.branchId && filters.branchId !== "all") {
      where.branchId = filters.branchId
    }

    if (filters.date) {
      where.date = boliviaDateRange(filters.date, filters.date)
    } else if (filters.dateFrom && filters.dateTo) {
      where.date = boliviaDateRange(filters.dateFrom, filters.dateTo)
    } else if (filters.dateFilter && filters.dateFilter !== "all") {
      const now = new Date()
      const start = new Date(now)

      switch (filters.dateFilter) {
        case "today":
          where.date = { gte: todayBoliviaRange().gte }
          break
        case "week":
          start.setDate(now.getDate() - 7)
          where.date = { gte: start }
          break
        case "month":
          start.setMonth(now.getMonth() - 1)
          where.date = { gte: start }
          break
        case "year":
          start.setFullYear(now.getFullYear() - 1)
          where.date = { gte: start }
          break
        default:
          break
      }
    }

    const expenses = await this.prisma.expense.findMany({
      where,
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
      orderBy: { date: "desc" },
    })

    return expenses.map(presentExpense)
  }
}
