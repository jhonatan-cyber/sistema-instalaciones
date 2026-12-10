import type { PrismaClient } from "@prisma/client";
import { CashDomainError } from "../../domain/errors";
import type { CashRecordReportQueryRepository } from "../../application/ports/cash-record-report-query-repository";
import { summarizeCashRecordFinancials } from "../../domain/cash-ledger";

export class PrismaCashRecordReportQueryRepository implements CashRecordReportQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getReportData(cashRecordId: string) {
    const cashRecord = await this.prisma.cashRecord.findUnique({
      where: { id: cashRecordId },
      include: {
        user: true,
        branch: true,
        closedByUser: true,
        movements: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!cashRecord) {
      throw new CashDomainError("Registro de caja no encontrado", 404);
    }

    const today = new Date(cashRecord.date).toISOString().split("T")[0];
    const sales = await this.prisma.sale.findMany({
      where: {
        date: {
          gte: new Date(`${today}T00:00:00.000Z`),
          lt: new Date(`${today}T23:59:59.999Z`),
        },
        branchId: cashRecord.branchId,
        status: "completada",
      },
      include: {
        client: true,
        seller: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    const audits = await this.prisma.cashAudit.findMany({
      where: { cashRecordId },
      include: {
        user: true,
      },
      orderBy: { timestamp: "asc" },
    });
    const ledger = summarizeCashRecordFinancials(
      Number(cashRecord.openingBalance),
      cashRecord.movements.map((movement) => ({
        type: movement.type,
        direction: movement.direction,
        amount: Number(movement.amount),
        paymentMethod: movement.paymentMethod,
        status: movement.status,
      })),
      {
        cashIncome: Number(cashRecord.cashIncome),
        qrIncome: Number(cashRecord.qrIncome),
        cardIncome: Number(cashRecord.cardIncome),
        transferIncome: Number(cashRecord.transferIncome),
        cashExpenses: Number(cashRecord.cashExpenses),
      },
    );

    return {
      cashRecord: {
        date: cashRecord.date,
        openingBalance: Number(cashRecord.openingBalance),
        closingBalance: Number(cashRecord.closingBalance || 0),
        expectedBalance: ledger.expectedBalance,
        notes: cashRecord.notes,
        closedAt: cashRecord.closedAt,
        user: cashRecord.user
          ? {
              firstName: cashRecord.user.firstName,
              lastName: cashRecord.user.lastName,
            }
          : null,
        branch: cashRecord.branch
          ? { name: cashRecord.branch.name, address: cashRecord.branch.address }
          : null,
        closedByUser: cashRecord.closedByUser
          ? {
              firstName: cashRecord.closedByUser.firstName,
              lastName: cashRecord.closedByUser.lastName,
            }
          : null,
      },
      sales: sales.map((sale) => ({
        paymentMethod: sale.paymentMethod,
        payments:
          (sale.payments as { method: string; amount: number }[] | null) ??
          undefined,
        total: Number(sale.total),
        date: sale.date,
        clientName: sale.clientName,
        client: sale.client
          ? { firstName: sale.client.firstName, lastName: sale.client.lastName }
          : null,
        seller: sale.seller
          ? { firstName: sale.seller.firstName, lastName: sale.seller.lastName }
          : null,
      })),
      audits: audits.map((audit) => ({
        action: audit.action,
        timestamp: audit.timestamp,
        user: audit.user
          ? { firstName: audit.user.firstName, lastName: audit.user.lastName }
          : null,
        details: audit.details,
      })),
    };
  }
}
