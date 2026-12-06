import type { Prisma, PrismaClient } from "@prisma/client"
import {
  assertCashRecordCanBeWithdrawn,
  calculateCashWithdrawalAvailableBalance,
  type CashRecordForWithdrawal,
  type CreateCashWithdrawalInput,
} from "../../domain/create-cash-withdrawal"
import { CashDomainError } from "../../domain/errors"
import type { CreateCashWithdrawalRepository } from "../../application/ports/create-cash-withdrawal-repository"
import { postCashMovement } from "./cash-movement"

const idempotencyPrefix = "cash-withdrawal"

function withdrawalResult(movement: {
  idempotencyKey: string
  cashRecordId: string
  amount: number | Prisma.Decimal
  metadata: Prisma.JsonValue | null
}) {
  const metadata = movement.metadata && typeof movement.metadata === "object" && !Array.isArray(movement.metadata)
    ? movement.metadata as Record<string, unknown>
    : {}

  return {
    idempotencyKey: movement.idempotencyKey,
    cashRecordId: movement.cashRecordId,
    amount: Number(movement.amount),
    reason: typeof metadata.reason === "string" ? metadata.reason : "Retiro de efectivo",
    notes: typeof metadata.notes === "string" ? metadata.notes : null,
  }
}

export class PrismaCreateCashWithdrawalRepository implements CreateCashWithdrawalRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateCashWithdrawalInput) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "cash_records" WHERE "id" = ${input.cashRecordId} FOR UPDATE`

      const idempotencyKey = `${idempotencyPrefix}:${input.userId}:${input.idempotencyKey}`
      const existing = await tx.cashMovement.findUnique({ where: { idempotencyKey } })
      if (existing) {
        if (existing.cashRecordId !== input.cashRecordId) {
          throw new CashDomainError("La clave de retiro ya fue utilizada", 409)
        }
        return withdrawalResult(existing)
      }

      const rawCashRecord = await tx.cashRecord.findUnique({
        where: { id: input.cashRecordId },
        include: { movements: true },
      })
      const cashRecord = rawCashRecord
        ? {
            ...rawCashRecord,
            openingBalance: Number(rawCashRecord.openingBalance),
            cashIncome: Number(rawCashRecord.cashIncome),
            qrIncome: Number(rawCashRecord.qrIncome),
            cardIncome: Number(rawCashRecord.cardIncome),
            transferIncome: Number(rawCashRecord.transferIncome),
            cashExpenses: Number(rawCashRecord.cashExpenses),
            movements: rawCashRecord.movements.map((movement) => ({
              type: movement.type,
              direction: movement.direction,
              amount: Number(movement.amount),
              paymentMethod: movement.paymentMethod,
              status: movement.status,
            })),
          } satisfies CashRecordForWithdrawal
        : null

      const { availableBalance } = assertCashRecordCanBeWithdrawn(cashRecord, input.amount)
      if (!cashRecord) throw new CashDomainError("Registro de caja no encontrado", 404)

      const posted = await postCashMovement(tx, {
        idempotencyKey,
        type: "cash_withdrawal",
        direction: "OUT",
        amount: input.amount,
        paymentMethod: "efectivo",
        cashRecordId: input.cashRecordId,
        branchId: input.branchId,
        userId: input.userId,
        referenceType: "cash_withdrawal",
        referenceId: input.idempotencyKey,
        metadata: {
          reason: input.reason.trim(),
          notes: input.notes?.trim() || null,
        } as Prisma.InputJsonValue,
      })

      if (!posted) {
        const duplicate = await tx.cashMovement.findUnique({ where: { idempotencyKey } })
        if (!duplicate || duplicate.cashRecordId !== input.cashRecordId) {
          throw new CashDomainError("La clave de retiro ya fue utilizada", 409)
        }
        return withdrawalResult(duplicate)
      }

      await tx.cashRecord.update({
        where: { id: input.cashRecordId },
        data: {
          closingBalance: { decrement: input.amount },
          cashExpenses: { increment: input.amount },
        },
      })

      return {
        idempotencyKey,
        cashRecordId: input.cashRecordId,
        amount: input.amount,
        reason: input.reason.trim(),
        notes: input.notes?.trim() || null,
        cashAvailable: Math.max(0, calculateCashWithdrawalAvailableBalance(cashRecord) - input.amount),
      }
    })
  }
}