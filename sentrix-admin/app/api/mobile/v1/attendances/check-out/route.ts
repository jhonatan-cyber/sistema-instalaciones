import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"
import {
  AttendanceConflictError,
  AttendanceNotFoundError,
  AttendanceValidationError,
  isAttendanceUserNotFoundError,
} from "@/modules/attendances/domain/attendance"
import { checkOutAttendanceWithPrisma } from "@/modules/attendances/interface/api/attendances"
import { omitProductCost } from "../../_lib/products"

export async function POST(request: NextRequest) {
  try {
    const access = await requirePermission(request, "asistencias", "edit")
    if (isPermissionError(access)) return access

    const attendance = await checkOutAttendanceWithPrisma({ userId: access.userId })
    return NextResponse.json(omitProductCost(attendance))
  } catch (error) {
    if (error instanceof AttendanceValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (isAttendanceUserNotFoundError(error)) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    if (error instanceof AttendanceNotFoundError) {
      return NextResponse.json({ error: "No se encontró registro de check-in para hoy" }, { status: 404 })
    }
    if (error instanceof AttendanceConflictError) {
      const status = error.message === "Debe registrar check-in antes del check-out" ? 400 : 409
      return NextResponse.json({ error: error.message }, { status })
    }
    logger.error("Failed to register mobile check-out:", error)
    return NextResponse.json({ error: "No se pudo registrar la salida" }, { status: 500 })
  }
}