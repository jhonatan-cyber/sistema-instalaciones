import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { PayrollSettingsConfig } from "../../domain/calculation";

type SalaryType = PayrollSettingsConfig["salaryType"];

export function toNumber(
  value: number | Prisma.Decimal | null | undefined,
): number {
  return Number(value ?? 0);
}

export function toSettingsConfig(
  settings: NonNullable<
    Awaited<ReturnType<typeof prisma.payrollSettings.findUnique>>
  >,
): PayrollSettingsConfig {
  return {
    salaryType: (settings.salaryType as SalaryType) || "monthly",
    baseSalary: toNumber(settings.baseSalary),
    hourlyRate: toNumber(settings.hourlyRate),
    standardHoursPerDay: toNumber(settings.standardHoursPerDay),
    standardDaysPerWeek: toNumber(settings.standardDaysPerWeek),
    overtimeEnabled: settings.overtimeEnabled,
    overtimeMultiplier: toNumber(settings.overtimeMultiplier),
    salesCommissionRate: toNumber(settings.salesCommissionRate),
    installCommissionRate: toNumber(settings.installCommissionRate),
    taxRate: toNumber(settings.taxRate),
    socialSecurityRate: toNumber(settings.socialSecurityRate),
    transportAllowance: toNumber(settings.transportAllowance),
    foodAllowance: toNumber(settings.foodAllowance),
  };
}

export const DEFAULT_CONFIG: PayrollSettingsConfig = {
  salaryType: "monthly",
  baseSalary: 0,
  hourlyRate: 0,
  standardHoursPerDay: 8,
  standardDaysPerWeek: 5,
  overtimeEnabled: true,
  overtimeMultiplier: 1.5,
  salesCommissionRate: 0,
  installCommissionRate: 0,
  taxRate: 0,
  socialSecurityRate: 0,
  transportAllowance: 0,
  foodAllowance: 0,
};
