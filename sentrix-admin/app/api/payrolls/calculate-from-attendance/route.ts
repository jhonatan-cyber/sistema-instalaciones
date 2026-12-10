import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextRequest, NextResponse } from "next/server"
import { calculatePayrollFromAttendanceWithPrisma } from "@/modules/payrolls/interface/api/payrolls"

export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "payrolls", "create");
  if (isPermissionError(access)) return access;

  try {
    const body = await request.json()
    const { userId, periodStart, periodEnd } = body

    if (!userId || !periodStart || !periodEnd) {
      return NextResponse.json(
        { error: "userId, periodStart y periodEnd son requeridos" },
        { status: 400 },
      )
    }

    const result = await calculatePayrollFromAttendanceWithPrisma({
      userId,
      periodStart,
      periodEnd,
    })

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof Error && error.message === "User not found") {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }

    if (
      error instanceof Error &&
      error.message === "El usuario no tiene configuración de planilla"
    ) {
      return NextResponse.json(
        {
          error:
            "El usuario no tiene configuración de planilla. Configure primero en Configuración de Planillas.",
        },
        { status: 400 },
      )
    }

    return NextResponse.json(
      { error: "Error al calcular planilla desde asistencias" },
      { status: 500 },
    )
  }
}
