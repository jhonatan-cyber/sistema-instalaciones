import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import {
  getPayrollSettingsWithPrisma,
  createPayrollSettingsWithPrisma,
  updatePayrollSettingsWithPrisma,
} from "@/modules/payroll-settings/interface/api/payroll-settings"
import {
  PayrollSettingsNotFoundError,
  PayrollSettingsAlreadyExistsError,
  isPayrollSettingsNotFoundError,
  isPayrollSettingsAlreadyExistsError,
  isUserNotFoundError,
  UserNotFoundError,
} from "@/modules/payroll-settings/domain/payroll-settings"
/**
 * GET /api/payroll-settings/[userId]
 * Obtener configuración de planilla de un usuario
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> | { userId: string } },
) {
  const access = await requirePermission(request, "payrolls", "view");
  if (isPermissionError(access)) return access;

  try {
    const resolvedParams = await Promise.resolve(params)
    const { userId } = resolvedParams

    const settings = await getPayrollSettingsWithPrisma(userId)
    return NextResponse.json(settings)
  } catch (error) {
    if (isPayrollSettingsNotFoundError(error)) {
      return NextResponse.json(
        { error: "Configuración no encontrada para este usuario" },
        { status: 404 },
      )
    }
    logger.error("Error fetching payroll settings:", error)
    return NextResponse.json(
      { error: "Failed to fetch payroll settings" },
      { status: 500 },
    )
  }
}

/**
 * PATCH /api/payroll-settings/[userId]
 * Actualizar configuración de planilla de un usuario
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> | { userId: string } },
) {
  const access = await requirePermission(request, "payrolls", "edit");
  if (isPermissionError(access)) return access;

  try {
    const resolvedParams = await Promise.resolve(params)
    const { userId } = resolvedParams
    const body = await request.json()

    const settings = await updatePayrollSettingsWithPrisma(userId, body)
    return NextResponse.json(settings)
  } catch (error) {
    if (isUserNotFoundError(error)) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }
    logger.error("Error updating payroll settings:", error)
    return NextResponse.json(
      { error: "Failed to update payroll settings" },
      { status: 500 },
    )
  }
}
