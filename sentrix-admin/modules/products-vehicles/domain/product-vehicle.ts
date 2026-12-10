export type ProductVehicleStatus = "active" | "inactive"

export type ProductVehicleInput = {
  vehicleId: string
  productId: string
  stock: number
  sourceBranchId?: string
  reason?: string
  createdBy?: string
  updatedBy?: string
}

export type ProductVehicleUpdateInput = {
  stock?: number
  updatedBy?: string
}

export function assertValidProductVehicleInput(
  input: unknown,
): asserts input is ProductVehicleInput {
  if (!input || typeof input !== "object") {
    throw new ProductVehicleDomainError(
      "INVALID_INPUT",
      "Datos de asignación inválidos",
    )
  }

  const data = input as Record<string, unknown>

  if (!data.vehicleId || typeof data.vehicleId !== "string") {
    throw new ProductVehicleDomainError(
      "INVALID_VEHICLE",
      "El vehículo es requerido",
    )
  }

  if (!data.productId || typeof data.productId !== "string") {
    throw new ProductVehicleDomainError(
      "INVALID_PRODUCT",
      "El producto es requerido",
    )
  }

  if (data.stock === undefined || typeof data.stock !== "number") {
    throw new ProductVehicleDomainError(
      "INVALID_STOCK",
      "El stock es requerido",
    )
  }
}

export function assertValidProductVehicleUpdateInput(
  input: unknown,
): asserts input is Partial<ProductVehicleUpdateInput> {
  if (!input || typeof input !== "object") {
    throw new ProductVehicleDomainError(
      "INVALID_INPUT",
      "Datos de actualización inválidos",
    )
  }
}

export class ProductVehicleNotFoundError extends Error {
  constructor(message = "Asignación no encontrada") {
    super(message)
    this.name = "ProductVehicleNotFoundError"
  }
}

export class ProductVehicleValidationError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "ProductVehicleValidationError"
  }
}

export class ProductVehicleDomainError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "ProductVehicleDomainError"
  }
}

export function isProductVehicleDomainError(
  error: unknown,
): error is ProductVehicleDomainError {
  return error instanceof ProductVehicleDomainError
}
