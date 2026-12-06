import type { Prisma, PrismaClient } from "@prisma/client";
import {
  normalizePaymentMethod,
  registerSalePaymentsInMetadata,
  type CashMetadata,
  type SalePaymentInput,
} from "../../domain/cash-income";
import type { RegisterSaleIncomeRepository } from "../../application/ports/register-sale-income-repository";
import { postCashMovement } from "./cash-movement";

export class PrismaRegisterSaleIncomeRepository implements RegisterSaleIncomeRepository {
  constructor(
    private readonly prisma: PrismaClient | Prisma.TransactionClient,
  ) {}

  async register(input: {
    cashRecordId: string;
    paymentMethod?: string | null;
    payments?: SalePaymentInput[] | null;
    total: number;
    saleId: string;
    clientName: string;
    timestamp: string;
  }) {
    const registerWithinTransaction = async (tx: Prisma.TransactionClient) => {
      const cashRecord = await tx.cashRecord.findUnique({
        where: { id: input.cashRecordId },
      });
      if (!cashRecord) return;

      const payments = input.payments?.length
        ? input.payments.map((payment) => ({
            ...payment,
            method: normalizePaymentMethod(payment.method),
          }))
        : [
            {
              method: normalizePaymentMethod(input.paymentMethod),
              amount: input.total,
            },
          ];
      const keys = payments.map(
        (payment) => `sale:${input.saleId}:${payment.method}`,
      );
      const posted = await tx.cashMovement.findMany({
        where: { idempotencyKey: { in: keys } },
        select: { idempotencyKey: true },
      });
      const postedKeys = new Set(
        posted.map((movement) => movement.idempotencyKey),
      );
      const pendingPayments = payments.filter(
        (payment) => !postedKeys.has(`sale:${input.saleId}:${payment.method}`),
      );
      if (pendingPayments.length === 0) return;

      const { metadata, incomeIncrements } = registerSalePaymentsInMetadata({
        metadata: (cashRecord.metadata as CashMetadata | null) ?? {},
        payments: pendingPayments,
        saleId: input.saleId,
        clientName: input.clientName,
        timestamp: input.timestamp,
      });
      const updateData: Record<string, unknown> = { metadata };
      let postedAmount = 0;

      for (const payment of pendingPayments) {
        const created = await postCashMovement(tx, {
          idempotencyKey: `sale:${input.saleId}:${payment.method}`,
          type: "sale",
          direction: "IN",
          amount: Number(payment.amount),
          paymentMethod: payment.method,
          cashRecordId: cashRecord.id,
          branchId: cashRecord.branchId,
          userId: cashRecord.userId,
          referenceType: "sale",
          referenceId: input.saleId,
        });
        if (created) postedAmount += Number(payment.amount);
      }

      for (const [field, amount] of Object.entries(incomeIncrements)) {
        updateData[field] = { increment: amount };
      }
      updateData.closingBalance = { increment: postedAmount };
      await tx.cashRecord.update({
        where: { id: cashRecord.id },
        data: updateData,
      });
    };

    // A sale already runs inside a Prisma transaction. TransactionClient does
    // not expose `$transaction`, so reuse it instead of attempting to nest one.
    if ("$transaction" in this.prisma) {
      await this.prisma.$transaction(registerWithinTransaction);
      return;
    }

    await registerWithinTransaction(this.prisma);
  }
}
