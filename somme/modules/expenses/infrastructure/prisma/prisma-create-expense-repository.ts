import type { PrismaClient } from "@prisma/client";
import { ExpenseSchema } from "@/modules/expenses/application/validations/expense";
import { ExpenseDomainError } from "../../domain/errors";
import { parseExpenseAmount, type ExpenseInput } from "../../domain/expense";
import type { CreateExpenseRepository } from "../../application/ports/create-expense-repository";
import { presentExpense } from "../../interface/presenters/expense-response";
import { postCashMovement } from "@/modules/cash/infrastructure/prisma/cash-movement";

export class PrismaCreateExpenseRepository implements CreateExpenseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: ExpenseInput) {
    const validation = ExpenseSchema.safeParse(input);

    if (!validation.success) {
      throw new ExpenseDomainError(
        "Datos inválidos",
        400,
        validation.error.format(),
      );
    }

    const expenseAmount = parseExpenseAmount(input.amount);

    const expense = await this.prisma.expense.create({
      data: {
        date: new Date(validation.data.date),
        description: validation.data.description,
        amount: expenseAmount,
        category: validation.data.category,
        responsibleUserId: validation.data.responsibleUserId,
        branchId: validation.data.branchId,
        notes: validation.data.notes || null,
      },
      include: {
        responsible: true,
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const openCashRecord = await this.prisma.cashRecord.findFirst({
      where: {
        branchId: validation.data.branchId,
        status: "open",
      },
    });

    let cashRecordUpdated = false;

    if (openCashRecord) {
      const movementCreated = await this.prisma.$transaction(async (tx) => {
        const created = await postCashMovement(tx, {
          idempotencyKey: `expense:${expense.id}`,
          type: "expense",
          direction: "OUT",
          amount: expenseAmount,
          paymentMethod: "efectivo",
          cashRecordId: openCashRecord.id,
          branchId: expense.branchId,
          userId: expense.responsibleUserId,
          referenceType: "expense",
          referenceId: expense.id,
        });
        if (created) {
          await tx.cashRecord.update({
            where: { id: openCashRecord.id },
            data: {
              cashExpenses: { increment: expenseAmount },
              closingBalance: { decrement: expenseAmount },
            },
          });
        }
        return created;
      });
      cashRecordUpdated = movementCreated;
    }

    return {
      ...presentExpense(expense),
      cashRecordUpdated,
    };
  }
}
