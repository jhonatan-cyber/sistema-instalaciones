import type { PrismaClient } from "@prisma/client"
import {
  formatCashRecordDate,
  parseUpdateCashRecordDate,
  type UpdateCashRecordInput,
} from "../../domain/update-cash-record"
import type { UpdateCashRecordRepository } from "../../application/ports/update-cash-record-repository"

export class PrismaUpdateCashRecordRepository implements UpdateCashRecordRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async update(input: UpdateCashRecordInput) {
    const updateData: Record<string, unknown> = {}

    if (input.date !== undefined && input.date !== null) {
      updateData.date = parseUpdateCashRecordDate(input.date)
    }

    if (input.openingBalance !== undefined && input.openingBalance !== null) {
      const openingBalance = Number(input.openingBalance)
      updateData.openingBalance = openingBalance
      updateData.closingBalance = openingBalance
    }

    if (input.notes !== undefined) {
      updateData.notes = input.notes
    }

    const updatedRecord = await this.prisma.cashRecord.update({
      where: { id: input.id as string },
      data: updateData,
      include: {
        user: true,
        branch: true,
      },
    })

    return {
      id: updatedRecord.id,
      date: formatCashRecordDate(updatedRecord.date),
      openingBalance: updatedRecord.openingBalance,
      cashIncome: updatedRecord.cashIncome,
      qrIncome: updatedRecord.qrIncome || 0,
      cardIncome: updatedRecord.cardIncome || 0,
      transferIncome: updatedRecord.transferIncome || 0,
      cashExpenses: updatedRecord.cashExpenses,
      closingBalance: updatedRecord.closingBalance,
      notes: updatedRecord.notes,
      userId: updatedRecord.userId,
      user: updatedRecord.user,
      userName: updatedRecord.user
        ? `${updatedRecord.user.firstName} ${updatedRecord.user.lastName}`
        : "Usuario no encontrado",
      branchId: updatedRecord.branchId,
      branch: updatedRecord.branch,
      branchName: updatedRecord.branch?.name || null,
      status: updatedRecord.status,
      closedAt: updatedRecord.closedAt,
      closedByUserId: updatedRecord.closedByUserId,
      metadata: updatedRecord.metadata,
      createdAt: updatedRecord.createdAt,
      updatedAt: updatedRecord.updatedAt,
    }
  }
}
