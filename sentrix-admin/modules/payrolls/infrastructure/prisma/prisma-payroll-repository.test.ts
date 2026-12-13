import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PrismaCreatePayrollRepository,
  PrismaListPayrollRepository,
  PrismaMarkPayrollAsPaidRepository,
  PrismaReportPayrollsRepository,
} from "./prisma-payroll-repository";
import type { PayrollInput, PayrollPaymentInput } from "../../domain/payroll";

const mocks = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  payrollFindMany: vi.fn(),
  payrollFindUnique: vi.fn(),
  payrollFindFirst: vi.fn(),
  payrollCreate: vi.fn(),
  payrollUpdate: vi.fn(),
  payrollDelete: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    payroll: {
      findMany: mocks.payrollFindMany,
      findUnique: mocks.payrollFindUnique,
      findFirst: mocks.payrollFindFirst,
      create: mocks.payrollCreate,
      update: mocks.payrollUpdate,
      delete: mocks.payrollDelete,
    },
  },
}));

const user = {
  id: "user-1",
  firstName: "Ada",
  lastName: "Lovelace",
  email: "ada@example.com",
  ci: "12345",
};

const payroll = {
  id: "payroll-1",
  userId: user.id,
  periodStart: new Date("2026-01-01T12:00:00.000Z"),
  periodEnd: new Date("2026-01-31T12:00:00.000Z"),
  baseSalary: 1000,
  hoursWorked: 40,
  hourlyRate: 25,
  overtimeHours: 0,
  overtimeRate: 37.5,
  salesCommissions: 100,
  installCommissions: 50,
  bonuses: 75,
  deductions: 125,
  grossPay: 1225,
  netPay: 1100,
  type: "monthly",
  status: "pending",
  description: "January payroll",
  notes: null,
  paymentDate: null,
  paymentMethod: null,
  paymentBankName: null,
  paymentAccountNumber: null,
  paymentTransactionRef: null,
  paymentCheckNumber: null,
  paymentWalletName: null,
  paymentWalletNumber: null,
  paymentWalletReference: null,
  paymentNotes: null,
  createdAt: new Date("2026-02-01T12:00:00.000Z"),
  updatedAt: new Date("2026-02-01T12:00:00.000Z"),
  user,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.userFindUnique.mockResolvedValue(user);
  mocks.payrollFindMany.mockResolvedValue([payroll]);
  mocks.payrollFindUnique.mockResolvedValue(payroll);
  mocks.payrollFindFirst.mockResolvedValue(null);
  mocks.payrollCreate.mockResolvedValue(payroll);
  mocks.payrollUpdate.mockResolvedValue({ ...payroll, status: "paid" });
  mocks.payrollDelete.mockResolvedValue(undefined);
});

describe("payroll repository modules", () => {
  it("applies list filters and maps the Prisma row to a response", async () => {
    const result = await new PrismaListPayrollRepository().list({
      search: "Ada",
      status: "pending",
      userId: "user-1",
      startDate: "2026-01-01",
      endDate: "2026-01-31",
    });

    expect(mocks.payrollFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: "pending",
          userId: "user-1",
          OR: expect.any(Array),
        }),
        orderBy: { periodStart: "desc" },
      }),
    );
    expect(result[0]).toMatchObject({
      id: "payroll-1",
      periodStart: "2026-01-01",
      periodEnd: "2026-01-31",
      userName: "Ada Lovelace",
      grossPay: 1225,
      netPay: 1100,
    });
  });

  it("fills create defaults and converts period/payment dates", async () => {
    const input = {
      userId: "user-1",
      periodStart: "2026-01-01",
      periodEnd: "2026-01-31",
      baseSalary: 1000,
    } as PayrollInput;

    await new PrismaCreatePayrollRepository().create(input);

    expect(mocks.payrollCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        periodStart: new Date("2026-01-01"),
        periodEnd: new Date("2026-01-31"),
        baseSalary: 1000,
        hoursWorked: 0,
        grossPay: 0,
        type: "monthly",
        status: "pending",
        paymentDate: null,
      }),
      include: expect.any(Object),
    });
  });

  it("marks an existing unpaid payroll paid with the supplied payment fields", async () => {
    const input = {
      paymentDate: "2026-02-15",
      paymentMethod: "transfer",
      bankName: "Banco Uno",
      accountNumber: "00123",
      transactionReference: "ref-1",
      notes: "paid in full",
    } as PayrollPaymentInput;

    await new PrismaMarkPayrollAsPaidRepository().markAsPaid(
      "payroll-1",
      input,
    );

    expect(mocks.payrollUpdate).toHaveBeenCalledWith({
      where: { id: "payroll-1" },
      data: expect.objectContaining({
        status: "paid",
        paymentDate: new Date("2026-02-15"),
        paymentMethod: "transfer",
        paymentBankName: "Banco Uno",
        paymentAccountNumber: "00123",
        paymentTransactionRef: "ref-1",
        paymentNotes: "paid in full",
      }),
      include: expect.any(Object),
    });
  });

  it("aggregates payroll report totals and status counts", async () => {
    mocks.payrollFindMany.mockResolvedValue([
      payroll,
      {
        ...payroll,
        id: "payroll-2",
        status: "paid",
        grossPay: 500,
        netPay: 450,
      },
    ]);

    const result = await new PrismaReportPayrollsRepository().report({
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      status: "all",
    });

    expect(result.summary).toEqual({
      totalPayrolls: 2,
      totalGrossPay: 1725,
      totalNetPay: 1550,
      totalDeductions: 250,
      totalCommissions: 300,
      byStatus: { pending: 1, approved: 0, paid: 1 },
    });
    expect(result.byUser[0]).toMatchObject({
      userId: "user-1",
      userName: "Ada Lovelace",
      count: 2,
      totalGrossPay: 1725,
      totalNetPay: 1550,
    });
  });
});
