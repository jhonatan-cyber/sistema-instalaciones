import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { VehicleDomainError } from "@/modules/vehicles/domain/vehicle"
import { getVehicleReportsWithPrisma } from "@/modules/vehicles/interface/api/vehicles"
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permissionCheck = await requirePermission(request, "vehiculos", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { id } = await params
    const reports = await getVehicleReportsWithPrisma(id)

    return NextResponse.json(reports)
  } catch (error) {
    if (error instanceof VehicleDomainError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.code === "NOT_FOUND" ? 404 : 400 },
      )
    }

    logger.error("Error fetching vehicle reports:", error)
    return NextResponse.json(
      { error: "Error al obtener reportes del vehiculo" },
      { status: 500 },
    )
  }
}
