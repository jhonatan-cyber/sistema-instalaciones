import {
  assertValidVehicleInput,
  VehicleInput,
  isVehicleDomainError,
  VehicleDomainError,
} from "../../domain/vehicle"
import type {
  CreateVehicleRepository,
  UpdateVehicleRepository,
  DeleteVehicleRepository,
  VehicleQueryRepository,
  ToggleVehicleStatusRepository,
  UpdateVehicleOperatorsRepository,
  VehicleResponse,
  VehicleReportsRepository,
  VehicleReportsResponse,
} from "../ports/vehicle-repository"

export class ListVehiclesUseCase {
  constructor(private readonly repository: VehicleQueryRepository) {}

  async execute(): Promise<VehicleResponse[]> {
    return this.repository.list()
  }
}

export class GetVehicleUseCase {
  constructor(private readonly repository: VehicleQueryRepository) {}

  async execute(id: string): Promise<VehicleResponse | null> {
    return this.repository.getById(id)
  }
}

export class CreateVehicleUseCase {
  constructor(private readonly repository: CreateVehicleRepository) {}

  async execute(input: unknown, operatorIds?: string[]): Promise<VehicleResponse> {
    try {
      assertValidVehicleInput(input)
    } catch (error) {
      if (isVehicleDomainError(error)) {
        throw error
      }
      throw new VehicleDomainError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.create(input as VehicleInput, operatorIds)
  }
}

export class UpdateVehicleUseCase {
  constructor(private readonly repository: UpdateVehicleRepository) {}

  async execute(id: string, input: unknown, operatorIds?: string[]): Promise<VehicleResponse> {
    try {
      if (!id) {
        throw new VehicleDomainError("INVALID_ID", "ID del vehículo es requerido")
      }
      return this.repository.update(id, input as Partial<VehicleInput>, operatorIds)
    } catch (error) {
      if (isVehicleDomainError(error)) {
        throw error
      }
      throw new VehicleDomainError(
        "UPDATE_ERROR",
        error instanceof Error ? error.message : "Error al actualizar vehículo",
      )
    }
  }
}

export class DeleteVehicleUseCase {
  constructor(private readonly repository: DeleteVehicleRepository) {}

  async execute(id: string): Promise<void> {
    if (!id) {
      throw new VehicleDomainError("INVALID_ID", "ID del vehículo es requerido")
    }
    return this.repository.delete(id)
  }
}

export class ToggleVehicleStatusUseCase {
  constructor(private readonly repository: ToggleVehicleStatusRepository) {}

  async execute(id: string, active: boolean): Promise<VehicleResponse> {
    if (!id) {
      throw new VehicleDomainError("INVALID_ID", "ID del vehiculo es requerido")
    }
    return this.repository.toggleStatus(id, active)
  }
}

export class UpdateVehicleOperatorsUseCase {
  constructor(private readonly repository: UpdateVehicleOperatorsRepository) {}

  async execute(id: string, operatorIds: string[]): Promise<VehicleResponse> {
    if (!id) {
      throw new VehicleDomainError("INVALID_ID", "ID del vehiculo es requerido")
    }
    return this.repository.updateOperators(id, operatorIds)
  }
}

export class GetVehicleReportsUseCase {
  constructor(private readonly repository: VehicleReportsRepository) {}

  async execute(id: string): Promise<VehicleReportsResponse> {
    if (!id) {
      throw new VehicleDomainError("INVALID_ID", "ID del vehiculo es requerido")
    }
    return this.repository.getReports(id)
  }
}
