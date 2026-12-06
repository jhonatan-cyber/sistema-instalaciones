import type { Prisma, PrismaClient } from "@prisma/client"
import type {
  CashRecordQueryRepository,
  ListCashRecordsFilters,
} from "../../application/ports/cash-record-query-repository"
import { startOfDayBolivia, endOfDayBolivia } from "@/lib/server/date-utils"
import { summarizeCashRecordFinancials } from "../../domain/cash-ledger"

export class PrismaCashRecordQueryRepository implements CashRecordQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(filters: ListCashRecordsFilters) {
    const where: Prisma.CashRecordWhereInput = {}

    if (filters.search) {
      where.OR = [
        { cashCode: { contains: filters.search, mode: "insensitive" } },
        { status: { contains: filters.search, mode: "insensitive" } },
        { branch: { name: { contains: filters.search, mode: "insensitive" } } },
      ]
    }

    if (filters.branchId && filters.branchId !== "all") {
      where.branchId = filters.branchId
    }

    if (filters.startDate || filters.endDate) {
      const startStr = filters.startDate || filters.endDate!
      const endStr = filters.endDate || filters.startDate!

      where.date = {
        gte: startOfDayBolivia(startStr),
        lte: endOfDayBolivia(endStr),
      }
    }

    if (filters.status === "open") {
      where.closedAt = null
    } else if (filters.status === "closed") {
      where.NOT = { closedAt: null }
    }

    if (!filters.startDate && !filters.endDate && filters.month && filters.month !== "all") {
      const [year, month] = filters.month.split("-").map(Number)
      // Inicio y fin de mes en Bolivia (UTC-4)
      const startStr = `${year}-${String(month).padStart(2, "0")}-01`
      const lastDay = new Date(year, month, 0).getDate()
      const endStr = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`

      where.date = {
        gte: startOfDayBolivia(startStr),
        lte: endOfDayBolivia(endStr),
      }
    }

    const cashRecords = await this.prisma.cashRecord.findMany({
      where,
      include: {
        user: true,
        branch: true,
        movements: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { date: "desc" },
    })

    return cashRecords.map((record) => {
      const dateObj = record.date
      const formattedDate = `${dateObj.getUTCFullYear()}-${String(
        dateObj.getUTCMonth() + 1,
      ).padStart(2, "0")}-${String(dateObj.getUTCDate()).padStart(2, "0")}`

      // Fuente única de verdad: calcular desde el ledger CashMovement
      const ledger = summarizeCashRecordFinancials(
        Number(record.openingBalance),
        record.movements.map((m) => ({
          type: m.type,
          direction: m.direction,
          amount: Number(m.amount),
          paymentMethod: m.paymentMethod,
          status: m.status,
        })),
        {
          cashIncome: Number(record.cashIncome),
          qrIncome: Number(record.qrIncome),
          cardIncome: Number(record.cardIncome),
          transferIncome: Number(record.transferIncome),
          cashExpenses: Number(record.cashExpenses),
        },
      )

      return {
        id: record.id,
        cashCode: record.cashCode,
        date: formattedDate,
        openingBalance: Number(record.openingBalance),
        // Campos derivados del ledger (reemplazan campos legacy)
        cashIncome: ledger.cashIncome,
        qrIncome: ledger.qrIncome,
        cardIncome: ledger.cardIncome,
        transferIncome: ledger.transferIncome,
        cashExpenses: ledger.totalOutgoing,
        // Para cerradas: saldo físico real; para abiertas: saldo esperado del ledger
        closingBalance: record.status === "closed"
          ? Number(record.closingBalance)
          : ledger.expectedBalance,
        notes: record.notes,
        userId: record.userId,
        userName: record.user
          ? `${record.user.firstName} ${record.user.lastName}`
          : "Usuario no encontrado",
        branchId: record.branchId,
        branchName: record.branch?.name || null,
        status: record.status,
        closedAt: record.closedAt,
        closedByUserId: record.closedByUserId,
        metadata: record.metadata,
      }
    })
  }
}
