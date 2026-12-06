import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { DatabaseAdminError } from "@/modules/system-ops/infrastructure/services/DatabaseAdminService"
import { restoreDatabaseWithPrisma } from "@/modules/system-ops/interface/api/system-ops"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 300

function toErrorResponse(error: unknown) {
  if (error instanceof DatabaseAdminError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    )
  }
  return NextResponse.json(
    { error: "No se pudo restaurar la base de datos." },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  )
}

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "database", "restore")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const formData = await request.formData()
    const uploadedFile =
      (formData.get("backupFile") as File | null) ||
      (formData.get("file") as File | null)
    const confirmationText = String(
      formData.get("confirmationText") ||
        formData.get("confirmation") ||
        formData.get("restoreConfirmation") ||
        "",
    )

    if (!uploadedFile) {
      throw new DatabaseAdminError("INVALID_UPLOAD", "Debes enviar un archivo de respaldo valido.", 400)
    }

    const restoreResult = await restoreDatabaseWithPrisma({
      userId: permissionCheck.userId,
      file: uploadedFile,
      confirmationText,
      headers: {
        forwardedFor: request.headers.get("x-forwarded-for"),
        realIp: request.headers.get("x-real-ip"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: "La base de datos fue restaurada correctamente.",
        data: restoreResult,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    )
  } catch (error) {
    return toErrorResponse(error)
  }
}
