import type { Prisma, PrismaClient } from "@prisma/client"
import { CashDomainError } from "../../domain/errors"
import {
  assertCashRecordCanBeClosed,
  calculateCashClosureReconciliation,
  getCashRecordDayRange,
  type CashRecordForClosure,
  type CloseCashRecordInput,
} from "../../domain/close-cash-record"
import { summarizeCashMovements } from "../../domain/cash-ledger"
import type { CloseCashRecordRepository } from "../../application/ports/close-cash-record-repository"

type CashRecordClosureMetadata = Prisma.JsonObject & {
  closure?: Record<string, unknown>
}

export class PrismaCloseCashRecordRepository implements CloseCashRecordRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async preview(cashRecordId: string, finalCashCount = 0) {
    const rawCashRecord = await this.prisma.cashRecord.findUnique({
      where: { id: cashRecordId },
      include: { movements: true },
    })
    if (!rawCashRecord) throw new CashDomainError("Registro de caja no encontrado", 404)

    const cashRecord: CashRecordForClosure = {
      ...rawCashRecord,
      openingBalance: Number(rawCashRecord.openingBalance),
      cashIncome: Number(rawCashRecord.cashIncome),
      qrIncome: Number(rawCashRecord.qrIncome),
      cardIncome: Number(rawCashRecord.cardIncome),
      transferIncome: Number(rawCashRecord.transferIncome),
      cashExpenses: Number(rawCashRecord.cashExpenses),
    }
    const range = getCashRecordDayRange(cashRecord, rawCashRecord.closedAt ?? new Date())
    const [sales, expenses, purchases] = await Promise.all([
      this.prisma.sale.findMany({ where: { cashRecordId } }),
      this.prisma.expense.findMany({
        where: { date: { gte: range.start, lte: range.end }, branchId: cashRecord.branchId },
      }),
      this.prisma.purchase.findMany({
        where: {
          date: { gte: range.start, lte: range.end },
          branchId: cashRecord.branchId || undefined,
          status: { not: "cancelada" },
        },
      }),
    ])
    const ledger = summarizeCashMovements(
      cashRecord.openingBalance,
      rawCashRecord.movements.map((movement) => ({
        direction: movement.direction,
        amount: Number(movement.amount),
        paymentMethod: movement.paymentMethod,
        status: movement.status,
      })),
    )

    return calculateCashClosureReconciliation({
      cashRecord,
      sales: sales.map((sale) => ({
        status: sale.status,
        paymentMethod: sale.paymentMethod,
        payments: (sale.payments as { method: string; amount: number }[] | null) ?? undefined,
        total: Number(sale.total),
      })),
      expenses: expenses.map((expense) => ({ amount: Number(expense.amount) })),
      purchases: purchases.map((purchase) => ({ total: Number(purchase.total) })),
      finalCashCount,
      ledger: { ...ledger, hasLedgerMovements: rawCashRecord.movements.length > 0 },
    })
  }

  async close(input: CloseCashRecordInput) {
    const rawCashRecord = await this.prisma.cashRecord.findUnique({
      where: { id: input.cashRecordId },
      include: {
        user: true,
        branch: true,
        movements: true,
      },
    })

    if (!rawCashRecord) {
      throw new CashDomainError("Registro de caja no encontrado", 404)
    }

    const cashRecord = assertCashRecordCanBeClosed({
      ...rawCashRecord,
      openingBalance: Number(rawCashRecord.openingBalance),
      cashIncome: Number(rawCashRecord.cashIncome),
      qrIncome: Number(rawCashRecord.qrIncome),
      cardIncome: Number(rawCashRecord.cardIncome),
      transferIncome: Number(rawCashRecord.transferIncome),
      cashExpenses: Number(rawCashRecord.cashExpenses),
    })

    const sales = await this.prisma.sale.findMany({
      where: {
        cashRecordId: input.cashRecordId,
      },
      include: {
        client: true,
        seller: true,
      },
    })

    const dayRange = getCashRecordDayRange(cashRecord)
    const expenses = await this.prisma.expense.findMany({
      where: {
        date: {
          gte: dayRange.start,
          lte: dayRange.end,
        },
        branchId: cashRecord.branchId,
      },
    })
    const purchases = await this.prisma.purchase.findMany({
      where: {
        date: {
          gte: dayRange.start,
          lte: dayRange.end,
        },
        branchId: cashRecord.branchId || undefined,
        status: { not: "cancelada" },
      },
    })

    const rawMovements = rawCashRecord.movements ?? []
    const ledger = summarizeCashMovements(
      Number(rawCashRecord.openingBalance),
      rawMovements.map((movement) => ({
        direction: movement.direction,
        amount: Number(movement.amount),
        paymentMethod: movement.paymentMethod,
        status: movement.status,
      })),
    )

    const reconciliation = calculateCashClosureReconciliation({
      cashRecord,
      sales: sales.map((sale) => ({
        status: sale.status,
        paymentMethod: sale.paymentMethod,
        payments: (sale.payments as { method: string; amount: number }[] | null) ?? undefined,
        total: Number(sale.total),
      })),
      expenses: expenses.map((expense) => ({
        amount: Number(expense.amount),
      })),
      purchases: purchases.map((purchase) => ({
        total: Number(purchase.total),
      })),
      finalCashCount: Number(input.finalCashCount),
      discrepancies: input.discrepancies,
      ledger: {
        ...ledger,
        hasLedgerMovements: rawMovements.length > 0,
      },
    })
    const closedAt = new Date()

    const updatedCashRecord = await this.prisma.cashRecord.update({
      where: { id: input.cashRecordId },
      data: {
        closingBalance: Number(input.finalCashCount),
        notes: input.notes || cashRecord.notes,
        status: "closed",
        closedAt,
        metadata: {
          ...((cashRecord.metadata as CashRecordClosureMetadata | null) ?? {}),
          closure: {
            ...reconciliation,
            closedBy: input.closedByLabel,
            closedAt: closedAt.toISOString(),
          },
        } as Prisma.InputJsonValue,
      },
      include: {
        user: true,
        branch: true,
      },
    })

    await this.createAuditIfPossible(input, reconciliation)

    return {
      success: true,
      cashRecord: updatedCashRecord,
      reconciliation,
    }
  }

  private async createAuditIfPossible(
    input: CloseCashRecordInput,
    reconciliation: ReturnType<typeof calculateCashClosureReconciliation>,
  ) {
    try {
      const auditUser = await this.prisma.user.findUnique({
        where: { id: input.closedByUserId },
      })

      if (!auditUser) {
        return
      }

      await this.prisma.cashAudit.create({
        data: {
          cashRecordId: input.cashRecordId,
          action: "CLOSE",
          userId: input.closedByUserId,
          details: {
            timestamp: new Date(),
            finalCashCount: reconciliation.finalCashCount,
            expectedCash: reconciliation.expectedCash,
            expectedBalance: reconciliation.expectedBalance,
            cashDiscrepancy: reconciliation.cashDiscrepancy,
            totalDiscrepancy: reconciliation.totalDiscrepancy,
            salesCount: reconciliation.salesCount,
            cancelledCount: reconciliation.cancelledCount,
            expensesCount: reconciliation.expensesCount,
            purchasesCount: reconciliation.purchasesCount,
            paymentTotals: reconciliation.paymentTotals,
            discrepancies: JSON.parse(JSON.stringify(reconciliation.discrepancies)),
          },
        },
      })
    } catch (auditError) {
      // La auditoria es secundaria al cierre de caja; no bloqueamos el cierre por este fallo.
      void auditError
    }
  }
}
