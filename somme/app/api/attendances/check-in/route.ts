import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { checkInAttendanceWithPrisma } from "@/modules/attendances/interface/api/attendances"
import {
  AttendanceConflictError,
  AttendanceValidationError,
  isAttendanceUserNotFoundError,
} from "@/modules/attendances/domain/attendance"

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "asistencias", "create")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const body = await request.json()
    const attendance = await checkInAttendanceWithPrisma(body)

    return NextResponse.json(attendance, { status: 201 })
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

    return NextResponse.json({ error: "Failed to register check-in" }, { status: 500 })
  }
}
