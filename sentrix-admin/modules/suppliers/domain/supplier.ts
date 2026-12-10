// Domain types and validation for Supplier module

export type SupplierInput = {
  name: string
  company?: string | null
  phone: string
  email?: string | null
  address?: string | null
}

export function assertValidSupplierInput(
  input: unknown,
): asserts input is SupplierInput {
  if (!input || typeof input !== "object") {
    throw new SupplierValidationError("INVALID_INPUT", "Datos del proveedor inválidos")
  }

  const data = input as Record<string, unknown>

  if (!data.name || typeof data.name !== "string" || data.name.length < 3) {
    throw new SupplierValidationError("INVALID_NAME", "El nombre debe tener al menos 3 caracteres")
  }

  if (!data.phone || typeof data.phone !== "string" || data.phone.length < 7) {
    throw new SupplierValidationError("INVALID_PHONE", "El teléfono debe tener al menos 7 caracteres")
  }

  if (data.email !== undefined && data.email !== null && typeof data.email !== "string") {
    throw new SupplierValidationError("INVALID_EMAIL", "Email inválido")
  }
}

export function assertValidSupplierId(id: unknown): asserts id is string {
  if (!id || typeof id !== "string") {
    throw new SupplierValidationError("INVALID_ID", "ID del proveedor es requerido")
  }
}

export class SupplierValidationError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "SupplierValidationError"
  }
}

export class SupplierNotFoundError extends Error {
  public code: string
  constructor(id: string) {
    super(`Proveedor con ID "${id}" no encontrado`)
    this.name = "SupplierNotFoundError"
    this.code = "NOT_FOUND"
  }
}

export function isSupplierValidationError(error: unknown): error is SupplierValidationError {
  return error instanceof SupplierValidationError
}

export function isSupplierNotFoundError(error: unknown): error is SupplierNotFoundError {
  return error instanceof SupplierNotFoundError
}