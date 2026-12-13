import { describe, expect, it } from "vitest";
import {
  calculatePayrollFormTotals,
  createDefaultPayrollFormValues,
  getPayrollIncomeSummary,
  getPayrollSettingValues,
  mapPayrollToFormValues,
  serializePayrollFormPayload,
} from "./payroll-form-model";
import type { Payroll } from "@/lib/types";

describe("payroll form model", () => {
  it("calculates gross and net pay using the form's rounding behavior", () => {
    expect(
      calculatePayrollFormTotals({
        baseSalary: 1000,
        hoursWorked: 10,
        hourlyRate: 20,
        overtimeHours: 2,
        overtimeRate: 30,
        salesCommissions: 10,
        installCommissions: 20,
        bonuses: 50,
        deductions: 100,
      }),
    ).toEqual({ grossPay: 1340, netPay: 1240 });

    expect(calculatePayrollFormTotals({ baseSalary: 1.045 })).toEqual({
      grossPay: 1.04,
      netPay: 1.04,
    });
  });

  it("summarizes only non-zero income components", () => {
    expect(
      getPayrollIncomeSummary({
        baseSalary: 1000,
        hoursWorked: 10,
        hourlyRate: 20,
        overtimeHours: 0,
        overtimeRate: 30,
        salesCommissions: 25,
        installCommissions: 0,
        bonuses: 50,
      }),
    ).toEqual([
      { label: "Salario base", value: 1000 },
      { label: "Horas trabajadas", value: 200 },
      { label: "Comisiones ventas", value: 25 },
      { label: "Bonos", value: 50 },
    ]);
  });

  it("maps payroll settings with defaults for optional values", () => {
    expect(
      getPayrollSettingValues({
        baseSalary: 1200,
        hourlyRate: 40,
        transportAllowance: 100,
        foodAllowance: 50,
        overtimeMultiplier: 2,
      }),
    ).toEqual({
      baseSalary: 1200,
      hourlyRate: 40,
      bonuses: 150,
      overtimeRate: 80,
    });
    expect(getPayrollSettingValues({})).toEqual({
      baseSalary: 0,
      hourlyRate: 0,
      bonuses: 0,
      overtimeRate: 0,
    });
  });

  it("creates defaults and maps an existing payroll to local date fields", () => {
    const defaults = createDefaultPayrollFormValues(
      new Date(2026, 2, 17, 12, 0, 0),
    );
    expect(defaults).toMatchObject({
      userId: "",
      periodStart: "2026-03-01",
      periodEnd: "2026-03-17",
      grossPay: 0,
      netPay: 0,
      type: "monthly",
      status: "pending",
    });

    const payroll = {
      id: "payroll-1",
      userId: "user-1",
      periodStart: "2026-03-01T12:00:00.000Z",
      periodEnd: "2026-03-15T12:00:00.000Z",
      baseSalary: 1200,
      hoursWorked: 10,
      hourlyRate: 40,
      overtimeHours: 2,
      overtimeRate: 60,
      salesCommissions: 30,
      installCommissions: 20,
      bonuses: 50,
      deductions: 100,
      grossPay: 1900,
      netPay: 1800,
      type: "monthly",
      status: "approved",
      description: null,
      notes: null,
      paymentDate: null,
      createdAt: new Date("2026-03-17T12:00:00.000Z"),
      updatedAt: new Date("2026-03-17T12:00:00.000Z"),
    } satisfies Payroll;

    expect(mapPayrollToFormValues(payroll)).toMatchObject({
      userId: "user-1",
      periodStart: "2026-03-01",
      periodEnd: "2026-03-15",
      baseSalary: 1200,
      grossPay: 1900,
      netPay: 1800,
      type: "monthly",
      status: "approved",
      description: "",
      notes: "",
      paymentDate: "",
    });
  });

  it("serializes period and payment dates while preserving an empty payment date", () => {
    const formValues = createDefaultPayrollFormValues(
      new Date(2026, 2, 17, 12, 0, 0),
    );
    formValues.periodStart = "2026-03-01";
    formValues.periodEnd = "2026-03-31";
    formValues.paymentDate = "";

    const payload = serializePayrollFormPayload(formValues);
    expect(payload.periodStart).toBe(new Date(2026, 2, 1).toISOString());
    expect(payload.periodEnd).toBe(new Date(2026, 2, 31).toISOString());
    expect(payload.paymentDate).toBeNull();

    formValues.paymentDate = "2026-03-20";
    expect(serializePayrollFormPayload(formValues).paymentDate).toBe(
      new Date(2026, 2, 20).toISOString(),
    );
  });
});
