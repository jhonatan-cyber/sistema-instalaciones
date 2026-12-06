export type BrandInput = {
  id?: string
  name: string
  logo?: string | null
}

export function assertValidBrandInput(input: unknown): asserts input is BrandInput {
  if (!input || typeof input !== "object") {
    throw new BrandValidationError("INVALID_INPUT", "Datos inválidos")
  }
  const data = input as Record<string, unknown>
  if (data.id !== undefined && (typeof data.id !== "string" || !data.id.trim())) {
    throw new BrandValidationError("INVALID_ID", "ID de marca inválido")
  }
  if (!data.name || typeof data.name !== "string" || !data.name.trim()) {
    throw new BrandValidationError("INVALID_NAME", "El nombre es requerido")
  }
  if (data.logo !== undefined && data.logo !== null && typeof data.logo !== "string") {
    throw new BrandValidationError("INVALID_LOGO", "El logo debe ser una URL o ruta válida")
  }
}

export class BrandValidationError extends Error {
  constructor(public code: string, public message: string) {
    super(message)
    this.name = "BrandValidationError"
  }
}

export class BrandNotFoundError extends Error {
  constructor() {
    super("Marca no encontrada")
    this.name = "BrandNotFoundError"
  }
}

export class BrandDuplicateError extends Error {
  constructor() {
    super("Ya existe una marca con ese nombre")
    this.name = "BrandDuplicateError"
  }
}

export function isBrandDomainError(error: unknown): error is BrandValidationError {
  return error instanceof BrandValidationError
}