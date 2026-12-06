import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"
import {
  AttendanceConflictError,
  AttendanceValidationError,
  isAttendanceUserNotFoundError,
} from "@/modules/attendances/domain/attendance"
import { checkInAttendanceWithPrisma } from "@/modules/attendances/interface/api/attendances"
import { omitProductCost } from "../../_lib/products"

export async function POST(request: NextRequest) {
  try {
    const access = await requirePermission(request, "asistencias", "create")
    if (isPermissionError(access)) return access

    let body: unknown
    try {
      body = await request.json()
    } catch {
      body = {}
    }
    const location =
      body && typeof body === "object" && "location" in body && typeof body.location === "string"
        ? body.location
        : null

    const attendance = await checkInAttendanceWithPrisma({ userId: access.userId, location })
    return NextResponse.json(omitProductCost(attendance), { status: 201 })
  } catch (error) {
    if (error instanceof AttendanceValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (isAttendanceUserNotFoundError(error)) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    if (error instanceof AttendanceConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    logger.error("Failed to register mobile check-in:", error)
    return NextResponse.json({ error: "No se pudo registrar la entrada" }, { status: 500 })
  }
}