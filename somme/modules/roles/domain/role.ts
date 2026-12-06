// Domain types and validation for Role module

export type RoleInput = {
  name: string
  description?: string | null
  permissions?: string[]
}

export type RoleUpdateInput = Partial<RoleInput>

export function assertValidRoleInput(input: unknown): asserts input is RoleInput {
  if (!input || typeof input !== "object") {
    throw new RoleValidationError("INVALID_INPUT", "Datos del rol inválidos")
  }

  const data = input as Record<string, unknown>

  if (!data.name || typeof data.name !== "string" || data.name.length < 2) {
    throw new RoleValidationError("INVALID_NAME", "El nombre debe tener al menos 2 caracteres")
  }

  if (data.description !== undefined && data.description !== null && typeof data.description !== "string") {
    throw new RoleValidationError("INVALID_DESCRIPTION", "La descripción debe ser texto")
  }

  if (data.permissions !== undefined && data.permissions !== null) {
    if (!Array.isArray(data.permissions)) {
      throw new RoleValidationError("INVALID_PERMISSIONS", "Los permisos deben ser un array")
    }
    for (const perm of data.permissions) {
      if (typeof perm !== "string") {
        throw new RoleValidationError("INVALID_PERMISSION_ITEM", "Cada permiso debe ser texto")
      }
    }
  }
}

export function assertValidRoleId(id: unknown): asserts id is string {
  if (!id || typeof id !== "string") {
    throw new RoleValidationError("INVALID_ID", "ID del rol es requerido")
  }
}

export function assertValidRoleUpdateInput(input: unknown): asserts input is RoleUpdateInput {
  if (!input || typeof input !== "object") {
    throw new RoleValidationError("INVALID_INPUT", "Datos del rol inválidos")
  }

  const data = input as Record<string, unknown>

  // For update, only validate that if fields are present, they are valid
  if (data.name !== undefined) {
    if (typeof data.name !== "string" || data.name.length < 2) {
      throw new RoleValidationError("INVALID_NAME", "El nombre debe tener al menos 2 caracteres")
    }
  }

  if (data.description !== undefined && data.description !== null && typeof data.description !== "string") {
    throw new RoleValidationError("INVALID_DESCRIPTION", "La descripción debe ser texto")
  }

  if (data.permissions !== undefined && data.permissions !== null) {
    if (!Array.isArray(data.permissions)) {
      throw new RoleValidationError("INVALID_PERMISSIONS", "Los permisos deben ser un array")
    }
    for (const perm of data.permissions) {
      if (typeof perm !== "string") {
        throw new RoleValidationError("INVALID_PERMISSION_ITEM", "Cada permiso debe ser texto")
      }
    }
  }
}

export class RoleValidationError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "RoleValidationError"
  }
}

export class RoleNotFoundError extends Error {
  public code: string
  constructor(id: string) {
    super(`Rol con ID "${id}" no encontrado`)
    this.name = "RoleNotFoundError"
    this.code = "NOT_FOUND"
  }
}

export class RoleInUseError extends Error {
  public code: string
  public userCount: number
  constructor(name: string, userCount: number) {
    super(`El rol "${name}" está en uso por ${userCount} usuario(s)`)
    this.name = "RoleInUseError"
    this.code = "IN_USE"
    this.userCount = userCount
  }
}

export class RoleAlreadyExistsError extends Error {
  public code: string
  constructor(name: string) {
    super(`Ya existe un rol con el nombre "${name}"`)
    this.name = "RoleAlreadyExistsError"
    this.code = "ALREADY_EXISTS"
  }
}

export function isRoleValidationError(error: unknown): error is RoleValidationError {
  return error instanceof RoleValidationError
}

export function isRoleNotFoundError(error: unknown): error is RoleNotFoundError {
  return error instanceof RoleNotFoundError
}

export function isRoleInUseError(error: unknown): error is RoleInUseError {
  return error instanceof RoleInUseError
}

export function isRoleAlreadyExistsError(error: unknown): error is RoleAlreadyExistsError {
  return error instanceof RoleAlreadyExistsError
}