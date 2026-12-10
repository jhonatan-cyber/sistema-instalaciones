import type { PrismaClient } from "@prisma/client"
import { ExpenseDomainError } from "../../domain/errors"
import type { DeleteExpenseRepository } from "../../application/ports/delete-expense-repository"
import { replaceCashMovements } from "@/modules/cash/infrastructure/prisma/cash-movement"

export class PrismaDeleteExpenseRepository implements DeleteExpenseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async delete(id: string) {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
      select: {
        amount: true,
        branchId: true,
      },
    })

    if (!expense) {
      throw new ExpenseDomainError("Gasto no encontrado", 404)
    }

    let cashRecordUpdated = false
    if (expense.branchId) {
      const openCashRecord = await this.prisma.cashRecord.findFirst({
        where: {
          branchId: expense.branchId,
          status: "open",
        },
      })

      if (openCashRecord) {
        await this.prisma.cashRecord.update({
          where: { id: openCashRecord.id },
          data: {
            cashExpenses: {
              decrement: expense.amount,
            },
          },
        })
        cashRecordUpdated = true
      }
    }

    // Revertir el movimiento OUT del ledger: el gasto eliminado ya no es egreso.
    await this.prisma.$transaction(async (tx) => {
      await replaceCashMovements(tx, "expense", id, [])
    })

    await this.prisma.expense.delete({
      where: { id },
    })

    return {
      success: true,
      message: "Gasto eliminado",
      cashRecordUpdated,
    }
  }
}
