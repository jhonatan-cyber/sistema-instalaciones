import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { createPayrollSettingsWithPrisma } from "@/modules/payroll-settings/interface/api/payroll-settings"
import {
  PayrollSettingsAlreadyExistsError,
  isPayrollSettingsAlreadyExistsError,
  isUserNotFoundError,
  UserNotFoundError,
} from "@/modules/payroll-settings/domain/payroll-settings"

export async function GET(request: NextRequest) {
  const access = await requirePermission(request, "payrolls", "view")
  if (isPermissionError(access)) return access

  const searchParams = new URL(request.url).searchParams
  const requestedPage = Number(searchParams.get("page"))
  const requestedLimit = Number(searchParams.get("limit"))
  const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const limit = Number.isInteger(requestedLimit) && requestedLimit > 0
    ? Math.min(requestedLimit, 100)
    : 50

  try {
    const { prisma } = await import("@/lib/prisma")
    const [settings, total] = await Promise.all([
      prisma.payrollSettings.findMany({
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          userId: true,
          salaryType: true,
          baseSalary: true,
          hourlyRate: true,
          standardHoursPerDay: true,
          standardDaysPerWeek: true,
          overtimeEnabled: true,
          overtimeMultiplier: true,
          salesCommissionRate: true,
          installCommissionRate: true,
          taxRate: true,
          socialSecurityRate: true,
          transportAllowance: true,
          foodAllowance: true,
          updatedAt: true,
          user: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      prisma.payrollSettings.count(),
    ])

    return NextResponse.json({
      data: settings.map((setting) => ({ ...setting, id: setting.userId })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    })
  } catch (error) {
    logger.error("Error listing payroll settings:", error)
    return NextResponse.json({ error: "Failed to fetch payroll settings" }, { status: 500 })
  }
}

/**
 * POST /api/payroll-settings
 * Crear configuración de planilla para un usuario
 */
export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "payrolls", "create");
  if (isPermissionError(access)) return access;

  try {
    const body = await request.json()

    if (!body.userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 },
      )
    }

    const settings = await createPayrollSettingsWithPrisma(body)
    return NextResponse.json(settings, { status: 201 })
  } catch (error) {
    if (isUserNotFoundError(error)) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }
    if (isPayrollSettingsAlreadyExistsError(error)) {
      return NextResponse.json(
        {
          error: "Ya existe configuración para este usuario. Use PATCH para actualizar.",
        },
        { status: 409 },
      );
    }
    logger.error("Error creating payroll settings:", error)
    return NextResponse.json(
      { error: "Failed to create payroll settings" },
      { status: 500 },
    )
  }
}
