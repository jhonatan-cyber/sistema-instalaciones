import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"import { requirePermission, isPermissionError } from "@/lib/api-permissions"// GET /api/products-vehicles
// Optional query param: vehicleId
export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    // Verificar permiso de lectura
    const permissionCheck = await requirePermission(req, "vehiculos", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { searchParams } = new URL(req.url)
    const vehicleId = searchParams.get("vehicleId") ?? undefined
    const page = searchParams.get("page")
      ? parseInt(searchParams.get("page")!)
      : undefined
    const limit = searchParams.get("limit")
      ? parseInt(searchParams.get("limit")!)
      : undefined

    const { listProductVehiclesWithPrisma } = await import(
      "@/modules/products-vehicles/interface/api/products-vehicles"
    )

    const result = await listProductVehiclesWithPrisma({
      vehicleId,
      page,
      limit,
    })

    return NextResponse.json(result.data)
  } catch (error) {
    logger.error("[PRODUCTS_VEHICLES_GET]", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal Error" },
      { status: 500 },
    )
  }
}

// POST /api/products-vehicles
// Add or update product stock in vehicle, or register withdrawals
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { vehicleId, productId, stock, quantity, type, reason, installationId, sourceBranchId } =
      body

    // For installation withdrawals, check installation permissions instead of vehicle permissions
    let permissionCheck
    if (type === "withdrawal" && installationId) {
      permissionCheck = await requirePermission(req, "installations", "edit")
    } else {
      // For regular vehicle product operations, check vehicle permissions
      permissionCheck = await requirePermission(req, "vehiculos", "edit")
    }

    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    // Get userId from the permission check
    const { userId } = permissionCheck

    if (!vehicleId || !productId) {
      return new NextResponse("Missing fields", { status: 400 })
    }

    const {
      withdrawProductVehicleWithPrisma,
      createProductVehicleWithPrisma,
    } = await import("@/modules/products-vehicles/interface/api/products-vehicles")

    // Si es un retiro (withdrawal), usar caso de uso CA
    if (type === "withdrawal" && quantity) {
      const result = await withdrawProductVehicleWithPrisma({
        vehicleId,
        productId,
        quantity,
        reason,
        installationId,
        userId,
      })

      return NextResponse.json(result, { status: 200 })
    }

    // OperaciÃ³n normal de asignaciÃ³n/actualizaciÃ³n de stock via Clean Architecture
    const result = await createProductVehicleWithPrisma({
      vehicleId,
      productId,
      stock: stock ?? 0,
      sourceBranchId: sourceBranchId ?? undefined,
      reason: reason ?? undefined,
      createdBy: userId,
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    logger.error("[PRODUCTS_VEHICLES_POST]", error)
    return new NextResponse(
      error instanceof Error ? error.message : "Internal Error",
      { status: 500 },
    )
  }
}
