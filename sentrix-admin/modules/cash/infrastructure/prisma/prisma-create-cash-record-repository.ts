import type { Prisma, PrismaClient } from "@prisma/client"
import {
  buildCashCode,
  hasUsableBranchId,
  parseCashRecordDate,
  type CreateCashRecordInput,
} from "../../domain/create-cash-record"
import { CashDomainError } from "../../domain/errors"
import type { CreateCashRecordRepository } from "../../application/ports/create-cash-record-repository"

export class PrismaCreateCashRecordRepository implements CreateCashRecordRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateCashRecordInput) {
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId as string },
    })

    if (!user) {
      throw new CashDomainError("User not found")
    }

    const createData: Prisma.CashRecordUncheckedCreateInput = {
      date: parseCashRecordDate(input.date as string),
      cashCode: buildCashCode(input.branchId),
      openingBalance: Number(input.openingBalance),
      cashIncome: Number(input.cashIncome) || 0,
      cashExpenses: Number(input.cashExpenses) || 0,
      closingBalance: Number(input.closingBalance) || Number(input.openingBalance),
      notes: input.notes || null,
      userId: input.userId as string,
      status: input.status || "open",
    }

    if (hasUsableBranchId(input.branchId)) {
      const branch = await this.prisma.branch.findUnique({
        where: { id: input.branchId as string },
      })

      if (!branch) {
        throw new CashDomainError("Branch not found")
      }

      createData.branchId = input.branchId as string
    }

    const cashRecord = await this.prisma.cashRecord.create({
      data: createData,
      include: {
        user: true,
        branch: true,
      },
    })

    const dateObj = cashRecord.date
    const formattedDate = `${dateObj.getUTCFullYear()}-${String(
      dateObj.getUTCMonth() + 1,
    ).padStart(2, "0")}-${String(dateObj.getUTCDate()).padStart(2, "0")}`

    return {
      id: cashRecord.id,
      cashCode: cashRecord.cashCode,
      date: formattedDate,
      openingBalance: cashRecord.openingBalance,
      cashIncome: cashRecord.cashIncome,
      qrIncome: cashRecord.qrIncome || 0,
      cardIncome: cashRecord.cardIncome || 0,
      transferIncome: cashRecord.transferIncome || 0,
      cashExpenses: cashRecord.cashExpenses,
      closingBalance: cashRecord.closingBalance,
      notes: cashRecord.notes,
      userId: cashRecord.userId,
      userName: cashRecord.user
        ? `${cashRecord.user.firstName} ${cashRecord.user.lastName}`
        : "Usuario no encontrado",
      branchId: cashRecord.branchId,
      branchName: cashRecord.branch?.name || null,
      status: cashRecord.status,
      closedAt: cashRecord.closedAt,
      closedByUserId: cashRecord.closedByUserId,
      metadata: cashRecord.metadata,
    }
  }
}
