// ============================================
// DOMAIN TYPES
// ============================================

export type CategoryInput = {
  name: string
  description?: string | null
  parentId?: string | null
}

export type ToggleCategoryInput = {
  active: boolean
}

// ============================================
// DOMAIN ERRORS
// ============================================

export class CategoryNotFoundError extends Error {
  constructor(message = "Categoria no encontrada") {
    super(message)
    this.name = "CategoryNotFoundError"
  }
}

export class CategoryHasProductsError extends Error {
  constructor(message = "No se puede eliminar la categoria porque tiene productos asociados") {
    super(message)
    this.name = "CategoryHasProductsError"
  }
}

export class CategoryDuplicateError extends Error {
  constructor(message = "Ya existe una categoria con ese nombre") {
    super(message)
    this.name = "CategoryDuplicateError"
  }
}

export class CategoryValidationError extends Error {
  constructor(message = "Datos de categoria invalidos") {
    super(message)
    this.name = "CategoryValidationError"
  }
}

// ============================================
// DOMAIN VALIDATION
// ============================================

export function assertValidCreateCategoryInput(
  input: unknown,
): asserts input is CategoryInput {
  if (!input || typeof input !== "object") {
    throw new CategoryValidationError("Datos de categoria invalidos")
  }

  const data = input as Record<string, unknown>

  if (!data.name || typeof data.name !== "string") {
    throw new CategoryValidationError("El nombre es requerido")
  }

  if (data.name.length < 2) {
    throw new CategoryValidationError("El nombre debe tener al menos 2 caracteres")
  }
}

export function assertValidUpdateCategoryInput(
  input: unknown,
): asserts input is Partial<CategoryInput> {
  if (!input || typeof input !== "object") {
    throw new CategoryValidationError("Datos de categoria invalidos")
  }
}

export function assertValidToggleCategoryInput(
  input: unknown,
): asserts input is ToggleCategoryInput {
  if (!input || typeof input !== "object") {
    throw new CategoryValidationError("Datos de categoria invalidos")
  }

  const data = input as Record<string, unknown>

  if (typeof data.active !== "boolean") {
    throw new CategoryValidationError("El campo 'active' debe ser un valor booleano")
  }
}

// ============================================
// TYPE GUARDS
// ============================================

export function isCategoryNotFoundError(error: unknown): error is CategoryNotFoundError {
  return error instanceof CategoryNotFoundError
}

export function isCategoryHasProductsError(error: unknown): error is CategoryHasProductsError {
  return error instanceof CategoryHasProductsError
}

export function isCategoryDuplicateError(error: unknown): error is CategoryDuplicateError {
  return error instanceof CategoryDuplicateError
}

export function isCategoryValidationError(error: unknown): error is CategoryValidationError {
  return error instanceof CategoryValidationError
}