import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { checkDatabaseHealthWithPrisma } from "@/modules/system-ops/interface/api/system-ops"

export async function POST(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "users", "manage")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const result = await checkDatabaseHealthWithPrisma()
    if (!result.success) {
      return NextResponse.json(
        {
          error: "Faltan tablas en la base de datos",
          missingTables: result.missingTables,
          message: result.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json(
      {
        error: "Error al verificar la base de datos",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
