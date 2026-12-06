import type { PrismaClient } from "@prisma/client"
import { ExpenseSchema } from "@/modules/expenses/application/validations/expense"
import { ExpenseDomainError } from "../../domain/errors"
import type { ExpenseInput } from "../../domain/expense"
import type { UpdateExpenseRepository } from "../../application/ports/update-expense-repository"
import { presentExpense } from "../../interface/presenters/expense-response"
import { replaceCashMovements } from "@/modules/cash/infrastructure/prisma/cash-movement"

export class PrismaUpdateExpenseRepository implements UpdateExpenseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async update(id: string, input: ExpenseInput) {
    const validation = ExpenseSchema.safeParse(input)

    if (!validation.success) {
      throw new ExpenseDomainError(
        "Datos inválidos",
        400,
        validation.error.format(),
      )
    }

    const originalExpense = await this.prisma.expense.findUnique({
      where: { id },
      select: {
        amount: true,
        branchId: true,
      },
    })

    if (!originalExpense) {
      throw new ExpenseDomainError("Gasto no encontrado", 404)
    }

    const newAmount = validation.data.amount
    const oldAmount = originalExpense.amount
    const amountDifference = newAmount - Number(oldAmount)

    const expense = await this.prisma.expense.update({
      where: { id },
      data: {
        date: new Date(validation.data.date),
        description: validation.data.description,
        amount: validation.data.amount,
        category: validation.data.category,
        responsibleUserId: validation.data.responsibleUserId,
        branchId: validation.data.branchId || null,
        notes: validation.data.notes || null,
      },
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

    let cashRecordUpdated = false

    if (amountDifference !== 0 || originalExpense.branchId !== validation.data.branchId) {
      if (originalExpense.branchId !== validation.data.branchId) {
        if (originalExpense.branchId) {
          const oldCashRecord = await this.prisma.cashRecord.findFirst({
            where: {
              branchId: originalExpense.branchId,
              status: "open",
            },
          })

          if (oldCashRecord) {
            await this.prisma.cashRecord.update({
              where: { id: oldCashRecord.id },
              data: {
                cashExpenses: {
                  decrement: oldAmount,
                },
              },
            })
          }
        }

        if (validation.data.branchId) {
          const newCashRecord = await this.prisma.cashRecord.findFirst({
            where: {
              branchId: validation.data.branchId,
              status: "open",
            },
          })

          if (newCashRecord) {
            await this.prisma.cashRecord.update({
              where: { id: newCashRecord.id },
              data: {
                cashExpenses: {
                  increment: newAmount,
                },
              },
            })
            cashRecordUpdated = true
          }
        }
      } else if (validation.data.branchId) {
        const cashRecord = await this.prisma.cashRecord.findFirst({
          where: {
            branchId: validation.data.branchId,
            status: "open",
          },
        })

        if (cashRecord) {
          await this.prisma.cashRecord.update({
            where: { id: cashRecord.id },
            data: {
              cashExpenses: {
                increment: amountDifference,
              },
            },
          })
          cashRecordUpdated = true
        }
      }
    }

    // Segunda fuente: el ledger. El reemplazo atómico revierte el movimiento
    // OUT anterior (monto/sucursal viejos) y postea el del estado actual,
    // o deja la referencia sin movimientos si la sucursal no tiene caja abierta.
    await this.prisma.$transaction(async (tx) => {
      const openCashRecord = validation.data.branchId
        ? await tx.cashRecord.findFirst({
            where: {
              branchId: validation.data.branchId,
              status: "open",
            },
          })
        : null

      await replaceCashMovements(
        tx,
        "expense",
        id,
        openCashRecord
          ? [
              {
                idempotencyKey: `expense:${id}:v${newAmount}`,
                type: "expense",
                direction: "OUT",
                amount: newAmount,
                paymentMethod: "efectivo",
                cashRecordId: openCashRecord.id,
                branchId: validation.data.branchId || null,
                userId: validation.data.responsibleUserId,
                metadata: {
                  updated: true,
                  amountBefore: oldAmount,
                  amountAfter: newAmount,
                },
              },
            ]
          : [],
      )
    })

    return {
      ...presentExpense(expense),
      cashRecordUpdated,
    }
  }
}
