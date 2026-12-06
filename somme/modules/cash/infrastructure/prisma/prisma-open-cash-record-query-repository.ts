import type { Prisma, PrismaClient } from "@prisma/client"
import type {
  GetOpenCashRecordFilters,
  OpenCashRecordQueryRepository,
} from "../../application/ports/open-cash-record-query-repository"
import { summarizeCashRecordFinancials } from "../../domain/cash-ledger"

export class PrismaOpenCashRecordQueryRepository implements OpenCashRecordQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getOpen(filters: GetOpenCashRecordFilters) {
    const where: Prisma.CashRecordWhereInput = {
      status: "open",
    }

    if (filters.branchId && filters.branchId !== "none") {
      where.branchId = filters.branchId
    }

    if (filters.userId && filters.userId !== "none") {
      where.userId = filters.userId
    }

    const openCashRecord = await this.prisma.cashRecord.findFirst({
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

    if (!openCashRecord) {
      return {
        isOpen: false,
        message: "No hay caja abierta",
      }
    }

    // Fuente única de verdad: calcular desde el ledger CashMovement
    const ledger = summarizeCashRecordFinancials(
      Number(openCashRecord.openingBalance),
      openCashRecord.movements.map((m) => ({
        type: m.type,
        direction: m.direction,
        amount: Number(m.amount),
        paymentMethod: m.paymentMethod,
        status: m.status,
      })),
      {
        cashIncome: Number(openCashRecord.cashIncome),
        qrIncome: Number(openCashRecord.qrIncome),
        cardIncome: Number(openCashRecord.cardIncome),
        transferIncome: Number(openCashRecord.transferIncome),
        cashExpenses: Number(openCashRecord.cashExpenses),
      },
    )

    return {
      isOpen: true,
      cashRecord: {
        id: openCashRecord.id,
        date: openCashRecord.date.toISOString().split("T")[0],
        openingBalance: openCashRecord.openingBalance,
        // Campos derivados del ledger (reemplazan campos legacy)
        cashIncome: ledger.cashIncome,
        qrIncome: ledger.qrIncome,
        cardIncome: ledger.cardIncome,
        transferIncome: ledger.transferIncome,
        cashExpenses: ledger.totalOutgoing,
        closingBalance: ledger.expectedBalance, // Caja abierta siempre muestra saldo esperado
        notes: openCashRecord.notes,
        userId: openCashRecord.userId,
        userName: `${openCashRecord.user.firstName} ${openCashRecord.user.lastName}`,
        branchId: openCashRecord.branchId,
        branchName: openCashRecord.branch?.name || null,
        openedAt: openCashRecord.date.toISOString(),
      },
    }
  }
}
