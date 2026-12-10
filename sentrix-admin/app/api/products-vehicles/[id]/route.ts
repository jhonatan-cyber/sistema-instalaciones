import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import {
  updateProductVehicleWithPrisma,
  deleteProductVehicleWithPrisma,
} from "@/modules/products-vehicles/interface/api/products-vehicles"
// PUT /api/products-vehicles/[id]
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(req, "vehiculos", "edit")
    if (isPermissionError(permissionCheck)) return permissionCheck
    const { userId } = permissionCheck

    const { id } = await params
    const { stock } = await req.json()

    const result = await updateProductVehicleWithPrisma(id, {
      stock: Number(stock),
      updatedBy: userId,
    })

    return NextResponse.json(result)
  } catch (error) {
    logger.error("[PRODUCT_VEHICLE_PUT]", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}

// DELETE /api/products-vehicles/[id]
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(req, "vehiculos", "delete")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { id } = await params

    await deleteProductVehicleWithPrisma(id)

    return NextResponse.json({ ok: true })
  } catch (error) {
    logger.error("[PRODUCT_VEHICLE_DELETE]", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    )
  }
}