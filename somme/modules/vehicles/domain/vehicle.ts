export type VehicleInput = {
  placa: string
  marca?: string | null
  modelo?: string | null
  anio?: number | null
  color?: string | null
  descripcion?: string | null
  activo?: boolean
}

export function assertValidVehicleInput(
  input: unknown,
): asserts input is VehicleInput {
  if (!input || typeof input !== "object") {
    throw new VehicleDomainError("INVALID_INPUT", "Datos inválidos")
  }

  const data = input as Record<string, unknown>

  if (!data.placa || typeof data.placa !== "string") {
    throw new VehicleDomainError("INVALID_PLACA", "La placa es requerida")
  }
}

export class VehicleDomainError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "VehicleDomainError"
  }
}

export function isVehicleDomainError(error: unknown): error is VehicleDomainError {
  return error instanceof VehicleDomainError
}