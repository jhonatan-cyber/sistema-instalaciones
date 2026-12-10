// Domain types and validation for Branch module

export type BranchInput = {
  id?: string
  name: string
  address?: string | null
  phone?: string | null
  email?: string | null
  type: "branch" | "warehouse"
}

export function assertValidBranchInput(
  input: unknown,
): asserts input is BranchInput {
  if (!input || typeof input !== "object") {
    throw new BranchValidationError("INVALID_INPUT", "Datos de la sucursal inválidos")
  }

  const data = input as Record<string, unknown>

  if (data.id !== undefined && (typeof data.id !== "string" || !data.id.trim())) {
    throw new BranchValidationError("INVALID_ID", "ID de sucursal inválido")
  }

  if (!data.name || typeof data.name !== "string" || data.name.length < 3) {
    throw new BranchValidationError("INVALID_NAME", "El nombre debe tener al menos 3 caracteres")
  }

  if (data.type !== undefined && data.type !== null) {
    if (typeof data.type !== "string" || !["branch", "warehouse"].includes(data.type)) {
      throw new BranchValidationError("INVALID_TYPE", "El tipo debe ser 'branch' o 'warehouse'")
    }
  }

  if (data.email !== undefined && data.email !== null && data.email !== "") {
    if (typeof data.email !== "string" || !data.email.includes("@")) {
      throw new BranchValidationError("INVALID_EMAIL", "Email inválido")
    }
  }
}

export function assertValidBranchId(id: unknown): asserts id is string {
  if (!id || typeof id !== "string") {
    throw new BranchValidationError("INVALID_ID", "ID de la sucursal es requerido")
  }
}

export class BranchValidationError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "BranchValidationError"
  }
}

export class BranchNotFoundError extends Error {
  public code: string
  constructor(id: string) {
    super(`Sucursal con ID "${id}" no encontrada`)
    this.name = "BranchNotFoundError"
    this.code = "NOT_FOUND"
  }
}

export function isBranchValidationError(error: unknown): error is BranchValidationError {
  return error instanceof BranchValidationError
}

export function isBranchNotFoundError(error: unknown): error is BranchNotFoundError {
  return error instanceof BranchNotFoundError
}