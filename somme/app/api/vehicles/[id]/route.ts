import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { getVehicleWithPrisma } from "@/modules/vehicles/interface/api/vehicles"
import {
  UpdateVehicleUseCase,
  DeleteVehicleUseCase,
} from "@/modules/vehicles/application/use-cases/vehicle-use-cases"
import {
  PrismaUpdateVehicleRepository,
  PrismaDeleteVehicleRepository,
} from "@/modules/vehicles/infrastructure/prisma/prisma-vehicle-repository"
import { VehicleDomainError } from "@/modules/vehicles/domain/vehicle"
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params

    const permissionCheck = await requirePermission(request, "vehiculos", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const vehicle = await getVehicleWithPrisma(id)
    if (!vehicle) {
      return new NextResponse("Vehicle not found", { status: 404 })
    }

    return NextResponse.json(vehicle)
  } catch (error) {
    logger.error("[VEHICLE_GET] Error details:", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params

    const permissionCheck = await requirePermission(req, "vehiculos", "edit")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { operatorIds, ...data } = await req.json()

    const useCase = new UpdateVehicleUseCase(new PrismaUpdateVehicleRepository())
    const vehicle = await useCase.execute(id, data, operatorIds)

    return NextResponse.json(vehicle)
  } catch (error) {
    if (error instanceof VehicleDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    logger.error("[VEHICLE_PUT] Error details:", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params

    const permissionCheck = await requirePermission(request, "vehiculos", "delete")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const useCase = new DeleteVehicleUseCase(new PrismaDeleteVehicleRepository())
    await useCase.execute(id)

    return new NextResponse(null, { status: 204 })
  } catch (error) {
    if (error instanceof VehicleDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    logger.error("[VEHICLE_DELETE]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}