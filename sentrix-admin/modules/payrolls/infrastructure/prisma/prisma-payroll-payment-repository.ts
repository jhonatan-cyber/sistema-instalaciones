import { prisma } from "@/lib/prisma";
import type { PayrollPaymentInput } from "../../domain/payroll";
import type {
  GetPayrollPaymentRepository,
  MarkPayrollAsPaidRepository,
  PayrollPaymentInfoResponse,
  PayrollResponse,
} from "../../application/ports/payroll-repository";
import {
  transformPayroll,
  transformPayrollPaymentInfo,
} from "./payroll-repository-mappers";

export class PrismaGetPayrollPaymentRepository implements GetPayrollPaymentRepository {
  async getPaymentById(id: string): Promise<PayrollPaymentInfoResponse | null> {
    const payroll = await prisma.payroll.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
    });

    if (!payroll) return null;
    return transformPayrollPaymentInfo(payroll);
  }
}

export class PrismaMarkPayrollAsPaidRepository implements MarkPayrollAsPaidRepository {
  async markAsPaid(
    id: string,
    input: PayrollPaymentInput,
  ): Promise<PayrollResponse | null> {
    const existing = await prisma.payroll.findUnique({ where: { id } });

    if (!existing) return null;
    if (existing.status === "paid") {
      throw new Error("PAYROLL_ALREADY_PAID");
    }

    const payroll = await prisma.payroll.update({
      where: { id },
      data: {
        status: "paid",
        paymentDate: new Date(input.paymentDate),
        paymentMethod: input.paymentMethod,
        paymentBankName: input.bankName ?? null,
        paymentAccountNumber: input.accountNumber ?? null,
        paymentTransactionRef: input.transactionReference ?? null,
        paymentCheckNumber: input.checkNumber ?? null,
        paymentWalletName: input.walletName ?? null,
        paymentWalletNumber: input.walletNumber ?? null,
        paymentWalletReference: input.walletReference ?? null,
        paymentNotes: input.notes ?? null,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            ci: true,
          },
        },
      },
    });

    return transformPayroll(payroll);
  }
}
