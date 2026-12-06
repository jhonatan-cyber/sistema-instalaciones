import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { checkOutAttendanceWithPrisma } from "@/modules/attendances/interface/api/attendances"
import {
  AttendanceConflictError,
  AttendanceNotFoundError,
  AttendanceValidationError,
  isAttendanceUserNotFoundError,
} from "@/modules/attendances/domain/attendance"

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "asistencias", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const attendance = await checkOutAttendanceWithPrisma(body)

    return NextResponse.json(attendance)
  } catch (error) {
    if (error instanceof AttendanceValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    if (isAttendanceUserNotFoundError(error)) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    if (error instanceof AttendanceNotFoundError) {
      return NextResponse.json(
        { error: "No se encontró registro de check-in para hoy" },
        { status: 404 },
      )
    }

    if (error instanceof AttendanceConflictError) {
      const status =
        error.message === "Debe registrar check-in antes del check-out" ? 400 : 409
      return NextResponse.json({ error: error.message }, { status })
    }

    return NextResponse.json({ error: "Failed to register check-out" }, { status: 500 })
  }
}
