import type { PrismaClient } from "@prisma/client"
import { summarizeCashMovements } from "@/modules/cash/domain/cash-ledger"

type CashIssue = {
  cashRecordId: string
  branchId: string | null
  date: string
  expectedClosingFromFields: number
  expectedClosingFromOps: number
  actualClosing: number
  diffFromFields: number
  diffFromOps: number
}

type PurchaseCoverageIssue = {
  purchaseId: string
  branchId: string | null
  expectedItems: number
  stockEntriesFound: number
  date: string
}

export type DailyReconciliationReport = {
  date: string
  generatedAt: string
  checkedCashRecords: number
  checkedPurchases: number
  cashIssues: CashIssue[]
  purchaseCoverageIssues: PurchaseCoverageIssue[]
}

function toDayRange(dateText?: string) {
  const base = dateText ? new Date(`${dateText}T00:00:00.000Z`) : new Date()
  const start = new Date(base)
  start.setUTCHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 1)
  return { start, end }
}

function round2(value: number) {
  return Math.round(value * 100) / 100
}

function extractRefundAmount(metadata: unknown): number {
  if (!metadata || typeof metadata !== "object") return 0
  const refunds = (metadata as { refunds?: unknown[] }).refunds
  if (!Array.isArray(refunds)) return 0
  return refunds.reduce<number>((acc, item) => {
    if (!item || typeof item !== "object") return acc
    const amount = Number((item as { amount?: unknown }).amount || 0)
    return acc + (Number.isFinite(amount) ? amount : 0)
  }, 0)
}

export async function runDailyReconciliationWithPrisma(
  prisma: PrismaClient,
  dateText?: string,
): Promise<DailyReconciliationReport> {
  const { start, end } = toDayRange(dateText)

  const [cashRecords, purchases] = await Promise.all([
    prisma.cashRecord.findMany({
      where: { date: { gte: start, lt: end } },
      include: {
        movements: {
          orderBy: { createdAt: "asc" },
          select: {
            direction: true,
            amount: true,
            paymentMethod: true,
            status: true,
          },
        },
      },
    }),
    prisma.purchase.findMany({
      where: {
        date: { gte: start, lt: end },
        status: { not: "cancelada" },
      },
      select: {
        id: true,
        branchId: true,
        date: true,
        items: {
          select: { id: true },
        },
      },
    }),
  ])

  const cashIssues: CashIssue[] = []
  for (const record of cashRecords) {
    const salesTotal = await prisma.sale.aggregate({
      _sum: { total: true },
      where: {
        date: { gte: start, lt: end },
        branchId: record.branchId,
        status: { not: "cancelada" },
      },
    })

    const purchasesTotal = await prisma.purchase.aggregate({
      _sum: { total: true },
      where: {
        date: { gte: start, lt: end },
        ...(record.branchId ? { branchId: record.branchId } : {}),
        status: { not: "cancelada" },
      },
    })

    const refundsTotal = extractRefundAmount(record.metadata)
    const opsExpected = round2(
      Number(record.openingBalance) +
        Number(salesTotal._sum.total || 0) -
        Number(purchasesTotal?._sum?.total || 0) -
        refundsTotal,
    )

    // Fuente única: calcular desde el ledger CashMovement
    const ledger = summarizeCashMovements(
      Number(record.openingBalance),
      record.movements.map((m) => ({
        direction: m.direction,
        amount: Number(m.amount),
        paymentMethod: m.paymentMethod,
        status: m.status,
      })),
    )
    const fieldsExpected = round2(ledger.expectedBalance)
    const actual = round2(Number(record.closingBalance))
    const diffFields = round2(actual - fieldsExpected)
    const diffOps = round2(actual - opsExpected)

    if (Math.abs(diffFields) >= 0.01 || Math.abs(diffOps) >= 0.01) {
      cashIssues.push({
        cashRecordId: record.id,
        branchId: record.branchId,
        date: record.date.toISOString(),
        expectedClosingFromFields: fieldsExpected,
        expectedClosingFromOps: opsExpected,
        actualClosing: actual,
        diffFromFields: diffFields,
        diffFromOps: diffOps,
      })
    }
  }

  const purchaseCoverageIssues: PurchaseCoverageIssue[] = []
  for (const purchase of purchases) {
    const stockEntriesCount = await prisma.stockEntry.count({
      where: {
        date: { gte: start, lt: end },
        reason: { contains: `[purchase:${purchase.id}]` },
      },
    })

    if (stockEntriesCount !== purchase.items.length) {
      purchaseCoverageIssues.push({
        purchaseId: purchase.id,
        branchId: purchase.branchId,
        expectedItems: purchase.items.length,
        stockEntriesFound: stockEntriesCount,
        date: purchase.date.toISOString(),
      })
    }
  }

  return {
    date: start.toISOString().slice(0, 10),
    generatedAt: new Date().toISOString(),
    checkedCashRecords: cashRecords.length,
    checkedPurchases: purchases.length,
    cashIssues,
    purchaseCoverageIssues,
  }
}
