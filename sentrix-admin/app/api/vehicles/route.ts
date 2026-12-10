import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { listVehiclesWithPrisma } from "@/modules/vehicles/interface/api/vehicles"
import { CreateVehicleUseCase } from "@/modules/vehicles/application/use-cases/vehicle-use-cases"
import { PrismaCreateVehicleRepository } from "@/modules/vehicles/infrastructure/prisma/prisma-vehicle-repository"
import { VehicleDomainError } from "@/modules/vehicles/domain/vehicle"
export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "vehiculos", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const vehicles = await listVehiclesWithPrisma()
    return NextResponse.json(vehicles)
  } catch (error) {
    logger.error("[VEHICLES_GET]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const permissionCheck = await requirePermission(req, "vehiculos", "create")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const { operatorIds, ...data } = await req.json()

    const useCase = new CreateVehicleUseCase(new PrismaCreateVehicleRepository())
    const vehicle = await useCase.execute(data, operatorIds)

    return NextResponse.json(vehicle, { status: 201 })
  } catch (error) {
    if (error instanceof VehicleDomainError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    logger.error("[VEHICLES_POST]", error)
    return NextResponse.json({ error: "Internal Error" }, { status: 500 })
  }
}