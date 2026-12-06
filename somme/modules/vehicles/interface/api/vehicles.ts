import type {
  VehicleReportsResponse,
  VehicleResponse,
} from "../../application/ports/vehicle-repository"
import {
  ListVehiclesUseCase,
  GetVehicleUseCase,
  GetVehicleReportsUseCase,
  ToggleVehicleStatusUseCase,
  UpdateVehicleOperatorsUseCase,
} from "../../application/use-cases/vehicle-use-cases"
import {
  PrismaToggleVehicleStatusRepository,
  PrismaUpdateVehicleOperatorsRepository,
  PrismaVehicleQueryRepository,
  PrismaVehicleReportsRepository,
} from "../../infrastructure/prisma/prisma-vehicle-repository"

const repository = new PrismaVehicleQueryRepository()
const listVehiclesUseCase = new ListVehiclesUseCase(repository)
const getVehicleUseCase = new GetVehicleUseCase(repository)
const toggleVehicleStatusUseCase = new ToggleVehicleStatusUseCase(
  new PrismaToggleVehicleStatusRepository(),
)
const updateVehicleOperatorsUseCase = new UpdateVehicleOperatorsUseCase(
  new PrismaUpdateVehicleOperatorsRepository(),
)
const getVehicleReportsUseCase = new GetVehicleReportsUseCase(
  new PrismaVehicleReportsRepository(),
)

export async function listVehiclesWithPrisma(): Promise<VehicleResponse[]> {
  return listVehiclesUseCase.execute()
}

export async function getVehicleWithPrisma(id: string): Promise<VehicleResponse | null> {
  return getVehicleUseCase.execute(id)
}

export async function toggleVehicleStatusWithPrisma(
  id: string,
  active: boolean,
): Promise<VehicleResponse> {
  return toggleVehicleStatusUseCase.execute(id, active)
}

export async function updateVehicleOperatorsWithPrisma(
  id: string,
  operatorIds: string[],
): Promise<VehicleResponse> {
  return updateVehicleOperatorsUseCase.execute(id, operatorIds)
}

export async function getVehicleReportsWithPrisma(
  id: string,
): Promise<VehicleReportsResponse> {
  return getVehicleReportsUseCase.execute(id)
}
