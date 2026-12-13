import { prisma } from "@/lib/prisma";
import type {
  PayrollGenerateInput,
  PayrollGenerateResult,
} from "../../domain/calculation";
import {
  DEFAULT_CONFIG,
  toNumber,
  toSettingsConfig,
} from "./payroll-settings-config";

export class PrismaPayrollGenerator {
  async generate(
    input: PayrollGenerateInput,
  ): Promise<PayrollGenerateResult[]> {
    const {
      periodStart,
      periodEnd,
      userIds,
      bonuses = 0,
      deductions = 0,
    } = input;
    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    const users =
      userIds && userIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: userIds }, status: "active" },
          })
        : await prisma.user.findMany({
            where: { status: "active" },
          });

    if (users.length === 0) {
      throw new Error("No se encontraron usuarios activos");
    }

    const results: PayrollGenerateResult[] = [];

    for (const user of users) {
      const settings = await prisma.payrollSettings.findUnique({
        where: { userId: user.id },
      });
      const config = settings ? toSettingsConfig(settings) : DEFAULT_CONFIG;

      const attendances = await prisma.attendance.findMany({
        where: {
          userId: user.id,
          date: { gte: startDate, lte: endDate },
        },
      });

      const totalHours = attendances.reduce(
        (sum, attendance) => sum + attendance.hoursWorked,
        0,
      );
      const standardHoursPerPeriod =
        config.standardHoursPerDay * config.standardDaysPerWeek * 4;
      const overtimeHours = config.overtimeEnabled
        ? Math.max(0, totalHours - standardHoursPerPeriod)
        : 0;
      const regularHours = totalHours - overtimeHours;

      const commissions = await prisma.commission.findMany({
        where: {
          userId: user.id,
          date: { gte: startDate, lte: endDate },
          status: "pendiente",
        },
      });

      const salesCommissions = commissions
        .filter((commission) => commission.type === "sale")
        .reduce((sum, commission) => sum + toNumber(commission.amount), 0);
      const installCommissions = commissions
        .filter((commission) => commission.type === "installation")
        .reduce(
          (sum, commission) => sum + toNumber(commission.installerCommission),
          0,
        );

      let baseSalary = 0;
      if (config.salaryType === "monthly") {
        baseSalary = config.baseSalary;
      } else if (config.salaryType === "hourly") {
        baseSalary = regularHours * config.hourlyRate;
      }

      const hoursPay = regularHours * config.hourlyRate;
      const overtimePay =
        overtimeHours * config.hourlyRate * config.overtimeMultiplier;
      const totalBonuses =
        config.transportAllowance + config.foodAllowance + bonuses;
      const grossPay =
        baseSalary +
        hoursPay +
        overtimePay +
        salesCommissions +
        installCommissions +
        totalBonuses;
      const taxDeduction = grossPay * (config.taxRate / 100);
      const socialSecurityDeduction =
        grossPay * (config.socialSecurityRate / 100);
      const totalDeductions =
        taxDeduction + socialSecurityDeduction + deductions;
      const netPay = grossPay - totalDeductions;

      const existing = await prisma.payroll.findFirst({
        where: {
          userId: user.id,
          periodStart: startDate,
          periodEnd: endDate,
        },
      });

      if (existing) {
        await prisma.payroll.update({
          where: { id: existing.id },
          data: {
            baseSalary,
            hoursWorked: totalHours,
            hourlyRate: config.hourlyRate,
            overtimeHours,
            overtimeRate: config.hourlyRate * config.overtimeMultiplier,
            salesCommissions,
            installCommissions,
            bonuses: totalBonuses,
            deductions: totalDeductions,
            grossPay,
            netPay,
          },
        });
      } else {
        await prisma.payroll.create({
          data: {
            userId: user.id,
            periodStart: startDate,
            periodEnd: endDate,
            baseSalary,
            hoursWorked: totalHours,
            hourlyRate: config.hourlyRate,
            overtimeHours,
            overtimeRate: config.hourlyRate * config.overtimeMultiplier,
            salesCommissions,
            installCommissions,
            bonuses: totalBonuses,
            deductions: totalDeductions,
            grossPay,
            netPay,
            type: "monthly",
            status: "pending",
          },
        });
      }

      results.push({
        userId: user.id,
        userName: `${user.firstName} ${user.lastName}`,
        periodStart,
        periodEnd,
        calculation: {
          baseSalary,
          hoursWorked: totalHours,
          regularHours,
          overtimeHours,
          hourlyRate: config.hourlyRate,
          overtimeRate: config.hourlyRate * config.overtimeMultiplier,
          hoursPay,
          overtimePay,
          salesCommissions,
          installCommissions,
          bonuses: totalBonuses,
          grossPay,
          deductions: {
            tax: taxDeduction,
            socialSecurity: socialSecurityDeduction,
            total: totalDeductions,
          },
          netPay,
        },
      });
    }

    return results;
  }
}
