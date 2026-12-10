import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { VehicleDomainError } from "@/modules/vehicles/domain/vehicle"
import { toggleVehicleStatusWithPrisma } from "@/modules/vehicles/interface/api/vehicles"
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "vehiculos", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { active } = await request.json()
    const { id } = await params
    const vehicle = await toggleVehicleStatusWithPrisma(id, active)

    return NextResponse.json(vehicle)
  } catch (error) {
    if (error instanceof VehicleDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.code === "NOT_FOUND" ? 404 : 400 },
      )
    }

    logger.error("Error toggling vehicle status:", error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    )
  }
}
