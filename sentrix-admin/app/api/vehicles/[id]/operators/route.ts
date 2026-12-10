import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { VehicleDomainError } from "@/modules/vehicles/domain/vehicle"
import { updateVehicleOperatorsWithPrisma } from "@/modules/vehicles/interface/api/vehicles"
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const access = await requirePermission(request, "vehiculos", "edit");
  if (isPermissionError(access)) return access;

  try {
    const { operatorIds } = await request.json()
    const { id } = await params
    const vehicle = await updateVehicleOperatorsWithPrisma(id, operatorIds)

    return NextResponse.json(vehicle)
  } catch (error) {
    if (error instanceof VehicleDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.code === "NOT_FOUND" ? 404 : 400 },
      )
    }

    logger.error("Error updating vehicle operators:", error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    )
  }
}
