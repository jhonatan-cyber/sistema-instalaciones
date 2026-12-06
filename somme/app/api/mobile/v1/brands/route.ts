import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"
import { listBrandsWithPrisma } from "@/modules/brands/interface/api/brands"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const [viewPermission, createPermission, editPermission, deletePermission, activatePermission, deactivatePermission] = await Promise.all([
      requirePermission(request, "brands", "view"),
      requirePermission(request, "brands", "create"),
      requirePermission(request, "brands", "edit"),
      requirePermission(request, "brands", "delete"),
      requirePermission(request, "brands", "activate"),
      requirePermission(request, "brands", "deactivate"),
    ])
    if (isPermissionError(viewPermission)) return viewPermission

    const brands = await listBrandsWithPrisma()
    return NextResponse.json({
      brands,
      permissions: {
        create: !isPermissionError(createPermission),
        edit: !isPermissionError(editPermission),
        delete: !isPermissionError(deletePermission),
        activate: !isPermissionError(activatePermission),
        deactivate: !isPermissionError(deactivatePermission),
      },
    })
  } catch (error) {
    logger.error("Failed to fetch mobile brands:", error)
    return NextResponse.json({ error: "No se pudieron cargar las marcas" }, { status: 500 })
  }
}