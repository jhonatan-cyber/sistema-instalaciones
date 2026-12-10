import { prisma } from "@/lib/prisma"
import type {
  PayrollSettingsInput,
  PayrollSettingsUpdateInput,
} from "../../domain/payroll-settings"
import type {
  GetPayrollSettingsRepository,
  CreatePayrollSettingsRepository,
  UpdatePayrollSettingsRepository,
  PayrollSettingsResponse,
} from "../../application/ports/payroll-settings-repository"
import {
  UserNotFoundError,
  PayrollSettingsAlreadyExistsError,
} from "../../domain/payroll-settings"

function transformPayrollSettings(payrollSettings: unknown): PayrollSettingsResponse {
  const p = payrollSettings as {
    id: string
    userId: string
    salaryType: string
    baseSalary: number
    hourlyRate: number
    standardHoursPerDay: number
    standardDaysPerWeek: number
    overtimeEnabled: boolean
    overtimeMultiplier: number
    salesCommissionRate: number
    installCommissionRate: number
    taxRate: number
    socialSecurityRate: number
    transportAllowance: number
    foodAllowance: number
    createdAt: Date
    updatedAt: Date
    user?: {
      firstName: string
      lastName: string
      email: string | null
    } | null
  }
  const user = p.user
  return {
    id: p.id,
    userId: p.userId,
    user: user
      ? {
          id: p.userId,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
        }
      : undefined,
    salaryType: p.salaryType,
    baseSalary: p.baseSalary,
    hourlyRate: p.hourlyRate,
    standardHoursPerDay: p.standardHoursPerDay,
    standardDaysPerWeek: p.standardDaysPerWeek,
    overtimeEnabled: p.overtimeEnabled,
    overtimeMultiplier: p.overtimeMultiplier,
    salesCommissionRate: p.salesCommissionRate,
    installCommissionRate: p.installCommissionRate,
    taxRate: p.taxRate,
    socialSecurityRate: p.socialSecurityRate,
    transportAllowance: p.transportAllowance,
    foodAllowance: p.foodAllowance,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }
}

export class PrismaGetPayrollSettingsRepository
  implements GetPayrollSettingsRepository
{
  async getByUserId(userId: string): Promise<PayrollSettingsResponse | null> {
    const payrollSettings = await prisma.payrollSettings.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })
    if (!payrollSettings) return null
    return transformPayrollSettings(payrollSettings)
  }
}

export class PrismaCreatePayrollSettingsRepository
  implements CreatePayrollSettingsRepository
{
  async create(input: PayrollSettingsInput): Promise<PayrollSettingsResponse> {
    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: input.userId },
    })
    if (!user) {
      throw new UserNotFoundError()
    }

    // Check if already exists
    const existing = await prisma.payrollSettings.findUnique({
      where: { userId: input.userId },
    })
    if (existing) {
      throw new PayrollSettingsAlreadyExistsError()
    }

    const payrollSettings = await prisma.payrollSettings.create({
      data: {
        userId: input.userId,
        salaryType: input.salaryType ?? "monthly",
        baseSalary: input.baseSalary ?? 0,
        hourlyRate: input.hourlyRate ?? 0,
        standardHoursPerDay: input.standardHoursPerDay ?? 8,
        standardDaysPerWeek: input.standardDaysPerWeek ?? 5,
        overtimeEnabled: input.overtimeEnabled ?? true,
        overtimeMultiplier: input.overtimeMultiplier ?? 1.5,
        salesCommissionRate: input.salesCommissionRate ?? 0,
        installCommissionRate: input.installCommissionRate ?? 0,
        taxRate: input.taxRate ?? 0,
        socialSecurityRate: input.socialSecurityRate ?? 0,
        transportAllowance: input.transportAllowance ?? 0,
        foodAllowance: input.foodAllowance ?? 0,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    return transformPayrollSettings(payrollSettings)
  }
}

export class PrismaUpdatePayrollSettingsRepository
  implements UpdatePayrollSettingsRepository
{
  async update(
    userId: string,
    input: PayrollSettingsUpdateInput,
  ): Promise<PayrollSettingsResponse> {
    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })
    if (!user) {
      throw new UserNotFoundError()
    }

    // Check if exists to update or create
    const existing = await prisma.payrollSettings.findUnique({
      where: { userId },
    })

    const updateData: Record<string, unknown> = {}
    if (input.salaryType !== undefined) updateData.salaryType = input.salaryType
    if (input.baseSalary !== undefined) updateData.baseSalary = input.baseSalary
    if (input.hourlyRate !== undefined) updateData.hourlyRate = input.hourlyRate
    if (input.standardHoursPerDay !== undefined)
      updateData.standardHoursPerDay = input.standardHoursPerDay
    if (input.standardDaysPerWeek !== undefined)
      updateData.standardDaysPerWeek = input.standardDaysPerWeek
    if (input.overtimeEnabled !== undefined)
      updateData.overtimeEnabled = input.overtimeEnabled
    if (input.overtimeMultiplier !== undefined)
      updateData.overtimeMultiplier = input.overtimeMultiplier
    if (input.salesCommissionRate !== undefined)
      updateData.salesCommissionRate = input.salesCommissionRate
    if (input.installCommissionRate !== undefined)
      updateData.installCommissionRate = input.installCommissionRate
    if (input.taxRate !== undefined) updateData.taxRate = input.taxRate
    if (input.socialSecurityRate !== undefined)
      updateData.socialSecurityRate = input.socialSecurityRate
    if (input.transportAllowance !== undefined)
      updateData.transportAllowance = input.transportAllowance
    if (input.foodAllowance !== undefined)
      updateData.foodAllowance = input.foodAllowance

    let payrollSettings
    if (existing) {
      // Update existing
      payrollSettings = await prisma.payrollSettings.update({
        where: { userId },
        data: updateData,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      })
    } else {
      // Create new with defaults merged from input
      payrollSettings = await prisma.payrollSettings.create({
        data: {
          userId,
          salaryType: input.salaryType ?? "monthly",
          baseSalary: input.baseSalary ?? 0,
          hourlyRate: input.hourlyRate ?? 0,
          standardHoursPerDay: input.standardHoursPerDay ?? 8,
          standardDaysPerWeek: input.standardDaysPerWeek ?? 5,
          overtimeEnabled: input.overtimeEnabled ?? true,
          overtimeMultiplier: input.overtimeMultiplier ?? 1.5,
          salesCommissionRate: input.salesCommissionRate ?? 0,
          installCommissionRate: input.installCommissionRate ?? 0,
          taxRate: input.taxRate ?? 0,
          socialSecurityRate: input.socialSecurityRate ?? 0,
          transportAllowance: input.transportAllowance ?? 0,
          foodAllowance: input.foodAllowance ?? 0,
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      })
    }

    return transformPayrollSettings(payrollSettings)
  }
}