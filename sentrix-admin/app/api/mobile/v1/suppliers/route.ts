import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"
import { listSuppliers } from "@/modules/suppliers/interface/api/suppliers"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const [viewPermission, createPermission, editPermission, deletePermission, detailsPermission] = await Promise.all([
      requirePermission(request, "suppliers", "view"),
      requirePermission(request, "suppliers", "create"),
      requirePermission(request, "suppliers", "edit"),
      requirePermission(request, "suppliers", "delete"),
      requirePermission(request, "suppliers", "details"),
    ])
    if (isPermissionError(viewPermission)) return viewPermission

    const search = new URL(request.url).searchParams.get("search") || undefined
    const suppliers = await listSuppliers({ search })

    return NextResponse.json({
      suppliers,
      permissions: {
        create: !isPermissionError(createPermission),
        edit: !isPermissionError(editPermission),
        delete: !isPermissionError(deletePermission),
        details: !isPermissionError(detailsPermission),
      },
    })
  } catch (error) {
    logger.error("Failed to fetch mobile suppliers:", error)
    return NextResponse.json({ error: "No se pudieron cargar los proveedores" }, { status: 500 })
  }
}