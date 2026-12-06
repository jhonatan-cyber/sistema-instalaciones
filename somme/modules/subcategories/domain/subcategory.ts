// ============================================
// DOMAIN TYPES
// ============================================

export type SubcategoryInput = {
  name: string
  description?: string | null
  parentId: string // Required for subcategories
}

export type ToggleSubcategoryInput = {
  active: boolean
}

// ============================================
// DOMAIN ERRORS
// ============================================

export class SubcategoryNotFoundError extends Error {
  constructor(message = "Subcategoria no encontrada") {
    super(message)
    this.name = "SubcategoryNotFoundError"
  }
}

export class SubcategoryValidationError extends Error {
  constructor(message = "Datos de subcategoria invalidos") {
    super(message)
    this.name = "SubcategoryValidationError"
  }
}

export class SubcategoryParentNotFoundError extends Error {
  constructor(message = "Categoria padre no encontrada") {
    super(message)
    this.name = "SubcategoryParentNotFoundError"
  }
}

export class SubcategoryDuplicateError extends Error {
  constructor(message = "Ya existe una subcategoria similar en esta categoria") {
    super(message)
    this.name = "SubcategoryDuplicateError"
  }
}

// ============================================
// DOMAIN VALIDATION
// ============================================

export function assertValidCreateSubcategoryInput(
  input: unknown,
): asserts input is SubcategoryInput {
  if (!input || typeof input !== "object") {
    throw new SubcategoryValidationError("Datos de subcategoria invalidos")
  }

  const data = input as Record<string, unknown>

  if (!data.name || typeof data.name !== "string") {
    throw new SubcategoryValidationError("El nombre es requerido")
  }

  if (data.name.length < 2) {
    throw new SubcategoryValidationError("El nombre debe tener al menos 2 caracteres")
  }

  if (!data.parentId || typeof data.parentId !== "string") {
    throw new SubcategoryValidationError("Se requiere una categoria padre")
  }
}

export function assertValidUpdateSubcategoryInput(
  input: unknown,
): asserts input is Partial<SubcategoryInput> {
  if (!input || typeof input !== "object") {
    throw new SubcategoryValidationError("Datos de subcategoria invalidos")
  }
}

export function assertValidToggleSubcategoryInput(
  input: unknown,
): asserts input is ToggleSubcategoryInput {
  if (!input || typeof input !== "object") {
    throw new SubcategoryValidationError("Datos de subcategoria invalidos")
  }

  const data = input as Record<string, unknown>

  if (typeof data.active !== "boolean") {
    throw new SubcategoryValidationError("El campo 'active' debe ser un valor booleano")
  }
}

// ============================================
// TYPE GUARDS
// ============================================

export function isSubcategoryNotFoundError(error: unknown): error is SubcategoryNotFoundError {
  return error instanceof SubcategoryNotFoundError
}

export function isSubcategoryValidationError(error: unknown): error is SubcategoryValidationError {
  return error instanceof SubcategoryValidationError
}

export function isSubcategoryParentNotFoundError(error: unknown): error is SubcategoryParentNotFoundError {
  return error instanceof SubcategoryParentNotFoundError
}

export function isSubcategoryDuplicateError(error: unknown): error is SubcategoryDuplicateError {
  return error instanceof SubcategoryDuplicateError
}