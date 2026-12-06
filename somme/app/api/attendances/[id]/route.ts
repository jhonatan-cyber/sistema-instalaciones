import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { 
  getAttendanceWithPrisma,
  updateAttendanceWithPrisma,
  deleteAttendanceWithPrisma 
} from "@/modules/attendances/interface/api/attendances"
import { AttendanceValidationError } from "@/modules/attendances/domain/attendance"
import { logger } from "@/lib/server/logger"
/**
 * GET /api/attendances/[id]
 * Obtener una asistencia específica
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const permissionCheck = await requirePermission(request, "attendance", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const resolvedParams = await Promise.resolve(params)
    const { id } = resolvedParams

    const attendance = await getAttendanceWithPrisma(id)

    if (!attendance) {
      return NextResponse.json({ error: "Attendance not found" }, { status: 404 })
    }

    return NextResponse.json(attendance)
  } catch (error) {
    logger.error("Error fetching attendance:", error)
    return NextResponse.json(
      { error: "Failed to fetch attendance" },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/attendances/[id]
 * Actualizar una asistencia
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    // Verificar autenticación
    const session = await auth(request);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Verificar permiso de edición de asistencias
    const permissionCheck = await requirePermission(request, "attendance", "edit");
    if (isPermissionError(permissionCheck)) {
      return permissionCheck;
    }

    const resolvedParams = await Promise.resolve(params)
    const { id } = resolvedParams
    const body = await request.json()

    // Verificar que la asistencia existe
    const existing = await getAttendanceWithPrisma(id)
    if (!existing) {
      return NextResponse.json({ error: "Attendance not found" }, { status: 404 })
    }

    try {
      const updated = await updateAttendanceWithPrisma(id, body)
      return NextResponse.json(updated)
    } catch (error) {
      if (error instanceof AttendanceValidationError) {
        return NextResponse.json(
          { error: error.message },
          { status: 400 }
        )
      }
      throw error
    }
  } catch (error) {
    logger.error("Error updating attendance:", error)
    return NextResponse.json(
      { error: "Failed to update attendance" },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/attendances/[id]
 * Eliminar una asistencia
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const permissionCheck = await requirePermission(request, "attendance", "delete")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const resolvedParams = await Promise.resolve(params)
    const { id } = resolvedParams

    const attendance = await getAttendanceWithPrisma(id)
    if (!attendance) {
      return NextResponse.json({ error: "Attendance not found" }, { status: 404 })
    }

    await deleteAttendanceWithPrisma(id)

    return NextResponse.json({ message: "Attendance deleted successfully" })
  } catch (error) {
    logger.error("Error deleting attendance:", error)
    return NextResponse.json(
      { error: "Failed to delete attendance" },
      { status: 500 }
    )
  }
}
