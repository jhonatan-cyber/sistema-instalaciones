import { beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaPayrollGenerator } from "./payroll-calculation";

const mocks = vi.hoisted(() => ({
  userFindMany: vi.fn(),
  settingsFindUnique: vi.fn(),
  attendanceFindMany: vi.fn(),
  commissionFindMany: vi.fn(),
  payrollFindFirst: vi.fn(),
  payrollCreate: vi.fn(),
  payrollUpdate: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findMany: mocks.userFindMany },
    payrollSettings: { findUnique: mocks.settingsFindUnique },
    attendance: { findMany: mocks.attendanceFindMany },
    commission: { findMany: mocks.commissionFindMany },
    payroll: {
      findFirst: mocks.payrollFindFirst,
      create: mocks.payrollCreate,
      update: mocks.payrollUpdate,
    },
  },
}));

const input = {
  periodStart: "2026-01-01",
  periodEnd: "2026-01-31",
  userIds: ["user-1"],
  bonuses: 20,
  deductions: 10,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.userFindMany.mockResolvedValue([
    { id: "user-1", firstName: "Ada", lastName: "Lovelace" },
  ]);
  mocks.settingsFindUnique.mockResolvedValue({
    salaryType: "monthly",
    baseSalary: 3000,
    hourlyRate: 20,
    standardHoursPerDay: 8,
    standardDaysPerWeek: 5,
    overtimeEnabled: true,
    overtimeMultiplier: 1.5,
    salesCommissionRate: 0,
    installCommissionRate: 0,
    taxRate: 5,
    socialSecurityRate: 10,
    transportAllowance: 100,
    foodAllowance: 50,
  });
  mocks.attendanceFindMany.mockResolvedValue([{ hoursWorked: 168 }]);
  mocks.commissionFindMany.mockResolvedValue([
    { type: "sale", amount: 100, installerCommission: 0 },
    { type: "installation", amount: 40, installerCommission: 25 },
  ]);
  mocks.payrollFindFirst.mockResolvedValue(null);
  mocks.payrollCreate.mockResolvedValue(undefined);
  mocks.payrollUpdate.mockResolvedValue(undefined);
});

describe("PrismaPayrollGenerator", () => {
  it("calculates the period and creates a payroll for an active user", async () => {
    const results = await new PrismaPayrollGenerator().generate(input);

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      userId: "user-1",
      userName: "Ada Lovelace",
      calculation: {
        baseSalary: 3000,
        hoursWorked: 168,
        regularHours: 160,
        overtimeHours: 8,
        salesCommissions: 100,
        installCommissions: 25,
        bonuses: 170,
        grossPay: 6735,
        deductions: { tax: 336.75, socialSecurity: 673.5, total: 1020.25 },
        netPay: 5714.75,
      },
    });
    expect(mocks.payrollCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        type: "monthly",
        status: "pending",
        grossPay: 6735,
        netPay: 5714.75,
      }),
    });
    expect(mocks.payrollUpdate).not.toHaveBeenCalled();
  });

  it("updates a payroll when the user already has a record for the period", async () => {
    mocks.payrollFindFirst.mockResolvedValue({ id: "payroll-1" });

    await new PrismaPayrollGenerator().generate(input);

    expect(mocks.payrollUpdate).toHaveBeenCalledWith({
      where: { id: "payroll-1" },
      data: expect.objectContaining({ grossPay: 6735, netPay: 5714.75 }),
    });
    expect(mocks.payrollCreate).not.toHaveBeenCalled();
  });

  it("rejects an empty active-user set without querying payroll data", async () => {
    mocks.userFindMany.mockResolvedValue([]);

    await expect(new PrismaPayrollGenerator().generate(input)).rejects.toThrow(
      "No se encontraron usuarios activos",
    );
    expect(mocks.settingsFindUnique).not.toHaveBeenCalled();
    expect(mocks.payrollFindFirst).not.toHaveBeenCalled();
  });
});
