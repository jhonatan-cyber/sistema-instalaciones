/**
 * Payroll Calculation Infrastructure
 * Handlers for payroll calculations using Prisma
 */

import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import type {
  PayrollSettingsConfig,
  AttendanceSummary,
  PayrollCalculation,
  PayrollCalculationInput,
  PayrollGenerateInput,
  PayrollGenerateResult,
} from "../../domain/calculation"

// Money/rate fields were migrated from Float to Decimal; Prisma returns
// Prisma.Decimal instances. Convert to plain numbers for payroll math.
function toNumber(value: number | Prisma.Decimal | null | undefined): number {
  return Number(value ?? 0)
}

type SalaryType = PayrollSettingsConfig["salaryType"]

function toSettingsConfig(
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
  }
}

// Default configuration when user has no settings
const DEFAULT_CONFIG: PayrollSettingsConfig = {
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
}

/**
 * Calculate payroll based on user config
 */
export class PrismaPayrollCalculator {
  async calculate(input: PayrollCalculationInput): Promise<PayrollCalculation> {
    const { userId, periodStart, periodEnd } = input
    const startDate = new Date(periodStart)
    const endDate = new Date(periodEnd)

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })
    if (!user) {
      throw new Error("User not found")
    }

    // Get settings or use defaults
    const settings = await prisma.payrollSettings.findUnique({
      where: { userId },
    })
    const config: PayrollSettingsConfig = settings
      ? toSettingsConfig(settings)
      : DEFAULT_CONFIG

    // Get attendances
    const attendances = await prisma.attendance.findMany({
      where: {
        userId,
        date: { gte: startDate, lte: endDate },
      },
    })

    const totalHours = attendances.reduce((sum, a) => sum + a.hoursWorked, 0)

    // Calculate hours
    const standardHoursPerPeriod = config.standardHoursPerDay * config.standardDaysPerWeek * 4
    const overtimeHours = config.overtimeEnabled
      ? Math.max(0, totalHours - standardHoursPerPeriod)
      : 0
    const regularHours = totalHours - overtimeHours

    // Get commissions
    const commissions = await prisma.commission.findMany({
      where: {
        userId,
        date: { gte: startDate, lte: endDate },
        status: "pendiente",
      },
    })

    const salesCommissions = commissions
      .filter((c) => c.type === "sale")
      .reduce((sum, c) => sum + toNumber(c.amount), 0)

    const installCommissions = commissions
      .filter((c) => c.type === "installation")
      .reduce((sum, c) => sum + toNumber(c.installerCommission), 0)

    // Calculate base salary
    let baseSalary = 0
    if (config.salaryType === "monthly") {
      baseSalary = config.baseSalary
    } else if (config.salaryType === "hourly") {
      baseSalary = regularHours * config.hourlyRate
    }

    // Calculate payments
    const hoursPay = regularHours * config.hourlyRate
    const overtimePay =
      overtimeHours * config.hourlyRate * config.overtimeMultiplier

    const bonuses = config.transportAllowance + config.foodAllowance

    const grossPay =
      baseSalary +
      hoursPay +
      overtimePay +
      salesCommissions +
      installCommissions +
      bonuses

    // Deductions
    const taxDeduction = grossPay * (config.taxRate / 100)
    const socialSecurityDeduction = grossPay * (config.socialSecurityRate / 100)
    const totalDeductions = taxDeduction + socialSecurityDeduction

    const netPay = grossPay - totalDeductions

    return {
      userId,
      userName: `${user.firstName} ${user.lastName}`,
      periodStart,
      periodEnd,
      calculation: {
        salaryType: config.salaryType,
        baseSalary,
        hourlyRate: config.hourlyRate,
        regularHours,
        hoursPay,
        overtimeHours,
        overtimeRate: config.hourlyRate * config.overtimeMultiplier,
        overtimePay,
        salesCommissions,
        installCommissions,
        bonuses,
        grossPay,
        deductions: {
          tax: taxDeduction,
          socialSecurity: socialSecurityDeduction,
          total: totalDeductions,
        },
        netPay,
      },
    }
  }
}

/**
 * Calculate payroll from actual attendance records
 */
export class PrismaPayrollAttendanceCalculator {
  async calculate(input: PayrollCalculationInput): Promise<PayrollCalculation> {
    const { userId, periodStart, periodEnd } = input
    const startDate = new Date(periodStart)
    const endDate = new Date(periodEnd)
    endDate.setHours(23, 59, 59, 999)

    // Get user with settings
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { payrollSettings: true },
    })
    if (!user) {
      throw new Error("User not found")
    }
    if (!user.payrollSettings) {
      throw new Error("El usuario no tiene configuración de planilla")
    }

    const settings = user.payrollSettings
    const standardHoursPerDay = settings.standardHoursPerDay || 8
    const overtimeMultiplier = settings.overtimeMultiplier || 1.5
    const toConfigNum = (value: number | Prisma.Decimal | null | undefined) => toNumber(value)    // Get attendances
    const attendances = await prisma.attendance.findMany({
      where: {
        userId,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: "asc" },
    })

    // Calculate attendance summary
    let totalHoursWorked = 0
    let regularHours = 0
    let overtimeHours = 0
    let daysPresent = 0
    let daysAbsent = 0
    let daysLate = 0
    let daysPermission = 0
    let daysSickLeave = 0

    attendances.forEach((attendance) => {
      const hours = attendance.hoursWorked || 0
      totalHoursWorked += hours

      if (hours <= standardHoursPerDay) {
        regularHours += hours
      } else {
        regularHours += standardHoursPerDay
        overtimeHours += hours - standardHoursPerDay
      }

      switch (attendance.status) {
        case "present":
          daysPresent++
          break
        case "absent":
          daysAbsent++
          break
        case "late":
          daysLate++
          daysPresent++
          break
        case "permission":
          daysPermission++
          break
        case "sick_leave":
          daysSickLeave++
          break
      }
    })

    // Calculate salary based on type
    let baseSalary = 0
    let hoursPay = 0
    let overtimePay = 0
    let hourlyRate = toConfigNum(settings.hourlyRate)

    if (settings.salaryType === "monthly") {
      const monthlySalary = toConfigNum(settings.baseSalary)
      const daysInMonth = 30
      const dailyRate = monthlySalary / daysInMonth
      baseSalary = dailyRate * daysPresent

      if (overtimeHours > 0 && settings.overtimeEnabled) {
        const monthlyHours = daysInMonth * standardHoursPerDay
        hourlyRate = monthlySalary / monthlyHours
        overtimePay = overtimeHours * hourlyRate * overtimeMultiplier
      } else {
        hourlyRate = monthlySalary / (daysInMonth * standardHoursPerDay)
      }
    } else if (settings.salaryType === "hourly") {
      hoursPay = regularHours * hourlyRate
      if (settings.overtimeEnabled) {
        overtimePay = overtimeHours * hourlyRate * overtimeMultiplier
      }
    } else if (settings.salaryType === "daily") {
      const dailyRate = toConfigNum(settings.baseSalary)
      baseSalary = daysPresent * dailyRate
      if (overtimeHours > 0 && settings.overtimeEnabled) {
        hourlyRate = dailyRate / standardHoursPerDay
        overtimePay = overtimeHours * hourlyRate * overtimeMultiplier
      }
    }

    // Get commissions
    const commissions = await prisma.commission.findMany({
      where: {
        userId,
        date: { gte: startDate, lte: endDate },
      },
    })

    const salesCommissions = commissions
      .filter((c) => c.type === "sale")
      .reduce((sum, c) => sum + toNumber(c.amount), 0)

    const installCommissions = commissions
      .filter((c) => c.type === "installation")
      .reduce((sum, c) => sum + toNumber(c.amount), 0)

    const bonuses = toNumber(settings.transportAllowance) + toNumber(settings.foodAllowance)

    const grossPay =
      baseSalary + hoursPay + overtimePay + salesCommissions + installCommissions + bonuses

    const taxAmount = grossPay * toConfigNum(settings.taxRate)
    const socialSecurityAmount = grossPay * toConfigNum(settings.socialSecurityRate)
    const totalDeductions = taxAmount + socialSecurityAmount
    const netPay = grossPay - totalDeductions

    const attendanceSummary: AttendanceSummary = {
      totalDays: attendances.length,
      daysPresent,
      daysAbsent,
      daysLate,
      daysPermission,
      daysSickLeave,
      totalHoursWorked: Number(totalHoursWorked.toFixed(2)),
      regularHours: Number(regularHours.toFixed(2)),
      overtimeHours: Number(overtimeHours.toFixed(2)),
    }

    return {
      userId,
      userName: `${user.firstName} ${user.lastName}`,
      periodStart,
      periodEnd,
      attendanceSummary,
      calculation: {
        salaryType: settings.salaryType,
        baseSalary: Number(baseSalary.toFixed(2)),
        hourlyRate: Number(hourlyRate.toFixed(2)),
        regularHours: Number(regularHours.toFixed(2)),
        hoursPay: Number(hoursPay.toFixed(2)),
        overtimeHours: Number(overtimeHours.toFixed(2)),
        overtimeRate: Number((hourlyRate * overtimeMultiplier).toFixed(2)),
        overtimePay: Number(overtimePay.toFixed(2)),
        salesCommissions: Number(salesCommissions.toFixed(2)),
        installCommissions: Number(installCommissions.toFixed(2)),
        bonuses: Number(bonuses.toFixed(2)),
        grossPay: Number(grossPay.toFixed(2)),
        deductions: {
          tax: Number(taxAmount.toFixed(2)),
          socialSecurity: Number(socialSecurityAmount.toFixed(2)),
          total: Number(totalDeductions.toFixed(2)),
        },
        netPay: Number(netPay.toFixed(2)),
      },
    }
  }
}

/**
 * Generate payrolls for users
 */
export class PrismaPayrollGenerator {
  async generate(input: PayrollGenerateInput): Promise<PayrollGenerateResult[]> {
    const { periodStart, periodEnd, userIds, bonuses = 0, deductions = 0 } = input
    const startDate = new Date(periodStart)
    const endDate = new Date(periodEnd)

    // Get users
    const users = userIds && userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds }, status: "active" },
        })
      : await prisma.user.findMany({
          where: { status: "active" },
        })

    if (users.length === 0) {
      throw new Error("No se encontraron usuarios activos")
    }

    const results: PayrollGenerateResult[] = []

    for (const user of users) {
      // Get settings or defaults
      const settings = await prisma.payrollSettings.findUnique({
        where: { userId: user.id },
      })
    const config: PayrollSettingsConfig = settings
      ? toSettingsConfig(settings)
      : DEFAULT_CONFIG

    // Get attendances
    const attendances = await prisma.attendance.findMany({
      where: {
        userId: user.id,
        date: { gte: startDate, lte: endDate },
        },
      })

      const totalHours = attendances.reduce((sum, a) => sum + a.hoursWorked, 0)

      const standardHoursPerPeriod =
        config.standardHoursPerDay * config.standardDaysPerWeek * 4
      const overtimeHours = config.overtimeEnabled
        ? Math.max(0, totalHours - standardHoursPerPeriod)
        : 0
      const regularHours = totalHours - overtimeHours

      // Get commissions
      const commissions = await prisma.commission.findMany({
        where: {
          userId: user.id,
          date: { gte: startDate, lte: endDate },
          status: "pendiente",
        },
      })

      const salesCommissions = commissions
        .filter((c) => c.type === "sale")
        .reduce((sum, c) => sum + toNumber(c.amount), 0)

      const installCommissions = commissions
        .filter((c) => c.type === "installation")
        .reduce((sum, c) => sum + toNumber(c.installerCommission), 0)

      // Calculate salary
      let baseSalary = 0
      if (config.salaryType === "monthly") {
        baseSalary = config.baseSalary
      } else if (config.salaryType === "hourly") {
        baseSalary = regularHours * config.hourlyRate
      }

      const hoursPay = regularHours * config.hourlyRate
      const overtimePay =
        overtimeHours * config.hourlyRate * config.overtimeMultiplier

      const totalBonuses = config.transportAllowance + config.foodAllowance + bonuses

      const grossPay =
        baseSalary +
        hoursPay +
        overtimePay +
        salesCommissions +
        installCommissions +
        totalBonuses

      const taxDeduction = grossPay * (config.taxRate / 100)
      const socialSecurityDeduction = grossPay * (config.socialSecurityRate / 100)
      const totalDeductions = taxDeduction + socialSecurityDeduction + deductions

      const netPay = grossPay - totalDeductions

      // Check existing payroll
      const existing = await prisma.payroll.findFirst({
        where: {
          userId: user.id,
          periodStart: startDate,
          periodEnd: endDate,
        },
      })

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
        })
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
        })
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
      })
    }

    return results
  }
}