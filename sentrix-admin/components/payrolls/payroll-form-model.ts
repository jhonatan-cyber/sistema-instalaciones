import { format } from "date-fns";
import { parseLocalDate } from "@/lib/format-utils";
import type { PayrollInput } from "@/modules/payrolls/application/validations/payroll";
import type { Payroll } from "@/lib/types";

export type PayrollFormValues = PayrollInput & { paymentDate?: string | null };

export interface PayrollCompensationFields {
  baseSalary?: number;
  hoursWorked?: number;
  hourlyRate?: number;
  overtimeHours?: number;
  overtimeRate?: number;
  salesCommissions?: number;
  installCommissions?: number;
  bonuses?: number;
  deductions?: number;
}

export interface PayrollSettingValues {
  baseSalary?: number | null;
  hourlyRate?: number | null;
  transportAllowance?: number | null;
  foodAllowance?: number | null;
  overtimeMultiplier?: number | null;
}

export function calculatePayrollFormTotals(values: PayrollCompensationFields) {
  const hoursPay = (values.hoursWorked || 0) * (values.hourlyRate || 0);
  const overtimePay = (values.overtimeHours || 0) * (values.overtimeRate || 0);
  const gross =
    (values.baseSalary || 0) +
    hoursPay +
    overtimePay +
    (values.salesCommissions || 0) +
    (values.installCommissions || 0) +
    (values.bonuses || 0);
  const net = gross - (values.deductions || 0);

  return {
    grossPay: Number(gross.toFixed(2)),
    netPay: Number(net.toFixed(2)),
  };
}

export function getPayrollIncomeSummary(values: PayrollCompensationFields) {
  return [
    { label: "Salario base", value: values.baseSalary || 0 },
    {
      label: "Horas trabajadas",
      value: (values.hoursWorked || 0) * (values.hourlyRate || 0),
    },
    {
      label: "Horas extra",
      value: (values.overtimeHours || 0) * (values.overtimeRate || 0),
    },
    { label: "Comisiones ventas", value: values.salesCommissions || 0 },
    { label: "Comisiones instalación", value: values.installCommissions || 0 },
    { label: "Bonos", value: values.bonuses || 0 },
  ].filter((item) => item.value && item.value !== 0);
}

export function getPayrollSettingValues(settings: PayrollSettingValues) {
  const hourlyRate = settings.hourlyRate ?? 0;
  return {
    baseSalary: settings.baseSalary ?? 0,
    hourlyRate,
    bonuses: (settings.transportAllowance ?? 0) + (settings.foodAllowance ?? 0),
    overtimeRate: hourlyRate * (settings.overtimeMultiplier ?? 1.5),
  };
}

export function createDefaultPayrollFormValues(
  now: Date = new Date(),
): PayrollFormValues {
  return {
    userId: "",
    periodStart: format(now, "yyyy-MM-01"),
    periodEnd: format(now, "yyyy-MM-dd"),
    baseSalary: 0,
    hoursWorked: 0,
    hourlyRate: 0,
    overtimeHours: 0,
    overtimeRate: 0,
    salesCommissions: 0,
    installCommissions: 0,
    bonuses: 0,
    deductions: 0,
    grossPay: 0,
    netPay: 0,
    type: "monthly",
    status: "pending",
    description: "",
    notes: "",
    paymentDate: "",
  };
}

export function mapPayrollToFormValues(payroll: Payroll): PayrollFormValues {
  return {
    userId: payroll.userId,
    periodStart: format(parseLocalDate(payroll.periodStart), "yyyy-MM-dd"),
    periodEnd: format(parseLocalDate(payroll.periodEnd), "yyyy-MM-dd"),
    baseSalary: payroll.baseSalary,
    hoursWorked: payroll.hoursWorked,
    hourlyRate: payroll.hourlyRate,
    overtimeHours: payroll.overtimeHours,
    overtimeRate: payroll.overtimeRate,
    salesCommissions: payroll.salesCommissions,
    installCommissions: payroll.installCommissions,
    bonuses: payroll.bonuses,
    deductions: payroll.deductions,
    grossPay: payroll.grossPay,
    netPay: payroll.netPay,
    type: payroll.type as PayrollFormValues["type"],
    status: payroll.status as PayrollFormValues["status"],
    description: payroll.description || "",
    notes: payroll.notes || "",
    paymentDate: payroll.paymentDate
      ? format(parseLocalDate(payroll.paymentDate), "yyyy-MM-dd")
      : "",
  };
}

export function serializePayrollFormPayload(data: PayrollFormValues) {
  return {
    ...data,
    periodStart: parseLocalDate(data.periodStart).toISOString(),
    periodEnd: parseLocalDate(data.periodEnd).toISOString(),
    paymentDate: data.paymentDate
      ? parseLocalDate(data.paymentDate).toISOString()
      : null,
  };
}
