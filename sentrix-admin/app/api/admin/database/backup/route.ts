import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import { NextRequest } from "next/server"
import { Readable } from "node:stream"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { DatabaseAdminError } from "@/modules/system-ops/infrastructure/services/DatabaseAdminService"
import { createDatabaseBackupWithPrisma } from "@/modules/system-ops/interface/api/system-ops"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 300

function toErrorResponse(error: unknown) {
  if (error instanceof DatabaseAdminError) {
    return Response.json(
      { error: error.message, code: error.code },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    )
  }
  return Response.json(
    { error: "No se pudo generar el backup completo de la base de datos." },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  )
}

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "database", "backup")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const backup = await createDatabaseBackupWithPrisma({
      userId: permissionCheck.userId,
      headers: {
        forwardedFor: request.headers.get("x-forwarded-for"),
        realIp: request.headers.get("x-real-ip"),
        userAgent: request.headers.get("user-agent"),
      },
    })

    const fileStat = await stat(backup.filePath)
    const fileStream = createReadStream(backup.filePath)
    const webStream = Readable.toWeb(fileStream) as unknown as ReadableStream<Uint8Array>

    return new Response(webStream, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${backup.fileName}"; filename*=UTF-8''${encodeURIComponent(backup.fileName)}`,
        "Content-Length": String(fileStat.size),
      },
    })
  } catch (error) {
    return toErrorResponse(error)
  }
}
