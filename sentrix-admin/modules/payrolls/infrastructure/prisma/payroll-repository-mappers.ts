import type { Prisma } from "@prisma/client";
import type {
  PayrollPaymentInfoResponse,
  PayrollResponse,
} from "../../application/ports/payroll-repository";

export type PayrollWithUser = Prisma.PayrollGetPayload<{
  include: {
    user: {
      select: {
        id: true;
        firstName: true;
        lastName: true;
        email: true;
        ci: true;
      };
    };
  };
}>;

export function transformPayroll(payroll: PayrollWithUser): PayrollResponse {
  const user = payroll.user;
  return {
    id: payroll.id,
    userId: payroll.userId,
    user: user
      ? {
          id: payroll.userId,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          ci: user.ci,
        }
      : undefined,
    userName: user ? `${user.firstName} ${user.lastName}` : undefined,
    userCi: user?.ci ?? null,
    periodStart: payroll.periodStart.toISOString().split("T")[0],
    periodEnd: payroll.periodEnd.toISOString().split("T")[0],
    baseSalary: Number(payroll.baseSalary),
    hoursWorked: payroll.hoursWorked,
    hourlyRate: Number(payroll.hourlyRate),
    overtimeHours: payroll.overtimeHours,
    overtimeRate: Number(payroll.overtimeRate),
    salesCommissions: Number(payroll.salesCommissions),
    installCommissions: Number(payroll.installCommissions),
    bonuses: Number(payroll.bonuses),
    deductions: Number(payroll.deductions),
    grossPay: Number(payroll.grossPay),
    netPay: Number(payroll.netPay),
    type: payroll.type,
    status: payroll.status,
    description: payroll.description,
    notes: payroll.notes,
    paymentDate: payroll.paymentDate
      ? payroll.paymentDate.toISOString().split("T")[0]
      : null,
    paymentMethod: payroll.paymentMethod,
    paymentBankName: payroll.paymentBankName,
    paymentAccountNumber: payroll.paymentAccountNumber,
    paymentTransactionRef: payroll.paymentTransactionRef,
    paymentCheckNumber: payroll.paymentCheckNumber,
    paymentWalletName: payroll.paymentWalletName,
    paymentWalletNumber: payroll.paymentWalletNumber,
    paymentWalletReference: payroll.paymentWalletReference,
    paymentNotes: payroll.paymentNotes,
    createdAt: payroll.createdAt.toISOString(),
    updatedAt: payroll.updatedAt.toISOString(),
  };
}

export function transformPayrollPaymentInfo(
  payroll: PayrollWithUser,
): PayrollPaymentInfoResponse {
  return {
    id: payroll.id,
    status: payroll.status,
    netPay: Number(payroll.netPay),
    paymentDate: payroll.paymentDate
      ? payroll.paymentDate.toISOString().split("T")[0]
      : null,
    paymentMethod: payroll.paymentMethod,
    paymentBankName: payroll.paymentBankName,
    paymentAccountNumber: payroll.paymentAccountNumber,
    paymentTransactionRef: payroll.paymentTransactionRef,
    paymentCheckNumber: payroll.paymentCheckNumber,
    paymentWalletName: payroll.paymentWalletName,
    paymentWalletNumber: payroll.paymentWalletNumber,
    paymentWalletReference: payroll.paymentWalletReference,
    paymentNotes: payroll.paymentNotes,
    user: payroll.user
      ? {
          id: payroll.user.id,
          firstName: payroll.user.firstName,
          lastName: payroll.user.lastName,
          email: payroll.user.email,
          ci: payroll.user.ci,
        }
      : undefined,
  };
}
