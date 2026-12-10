import type { Prisma, PrismaClient } from "@prisma/client"
import { boliviaDateRange, todayBoliviaRange } from "@/lib/server/date-utils"
import type {
  ListPurchasesFilters,
  PurchasesQueryRepository,
} from "../../application/ports/purchases-query-repository"
import { presentPurchase } from "../../interface/presenters/purchase-response"

export class PrismaPurchasesQueryRepository implements PurchasesQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(filters: ListPurchasesFilters) {
    const where: Prisma.PurchaseWhereInput = {}

    if (filters.status && filters.status !== "all") {
      where.status = filters.status
    }

    if (filters.branchId && filters.branchId !== "all") {
      where.branchId = filters.branchId
    }

    if (filters.date) {
      where.date = boliviaDateRange(filters.date, filters.date)
    } else if (filters.dateFrom && filters.dateTo) {
      where.date = boliviaDateRange(filters.dateFrom, filters.dateTo)
    }

    const dateFilterRange = resolvePurchaseDateFilter(filters.dateFilter)
    if (dateFilterRange && !where.date) {
      where.date = dateFilterRange
    }

    if (filters.search) {
      where.OR = [
        {
          supplier: {
            name: {
              contains: filters.search,
              mode: "insensitive",
            },
          },
        },
        {
          id: {
            contains: filters.search,
            mode: "insensitive",
          },
        },
        {
          notes: {
            contains: filters.search,
            mode: "insensitive",
          },
        },
      ]
    }

    const purchases = await this.prisma.purchase.findMany({
      where,
      include: {
        supplier: true,
        buyer: true,
        branch: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return purchases.map(presentPurchase)
  }
}

function resolvePurchaseDateFilter(
  dateFilter?: string | null,
): Prisma.DateTimeFilter | undefined {
  if (!dateFilter || dateFilter === "all") {
    return undefined
  }

  const now = new Date()
  const start = new Date()

  switch (dateFilter) {
    case "today":
      return todayBoliviaRange()
    case "week":
      start.setDate(now.getDate() - 7)
      return {
        gte: start,
      }
    case "month":
      start.setMonth(now.getMonth() - 1)
      return {
        gte: start,
      }
    case "year":
      start.setFullYear(now.getFullYear() - 1)
      return {
        gte: start,
      }
    default:
      return undefined
  }
}
