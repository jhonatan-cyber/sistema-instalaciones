import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { forceRefreshWithPrisma } from "@/modules/auth/interface/api/auth"
import { AuthUserNotFoundError } from "@/modules/auth/domain/auth"
import { requirePermission, isPermissionError } from "@/lib/api-permissions";
/**
 * API para forzar la actualización de permisos de un usuario
 * Elimina todas las sesiones activas del usuario para forzar un nuevo login
 */
export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "users", "edit");
  if (isPermissionError(access)) return access;
  try {
    const body = await request.json()
    const { userId, email } = body

    if (!userId && !email) {
      return NextResponse.json(
        { error: "Se requiere userId o email" },
        { status: 400 }
      )
    }

    const result = await forceRefreshWithPrisma({ userId, email })

    return NextResponse.json({
      message: "Sesiones eliminadas exitosamente",
      ...result,
    })
  } catch (error) {
    if (error instanceof AuthUserNotFoundError) {
      return NextResponse.json(
        { error: error.message },
        { status: 404 }
      )
    }
    logger.error("Error forcing refresh:", error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}
