import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { listInstallersWithPrisma } from "@/modules/installers/interface/api/installers"
export async function GET(request: NextRequest) {
  try {
    // Verificar permiso de ventas (para poder ver instaladores)
    const permissionCheck = await requirePermission(request, "sales", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const installers = await listInstallersWithPrisma()

    return NextResponse.json(installers)
  } catch (error) {
    logger.error("Error fetching installers:", error)
    return NextResponse.json(
      { error: "Failed to fetch installers" },
      { status: 500 }
    )
  }
}
