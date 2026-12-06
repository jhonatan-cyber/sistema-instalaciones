// ============================================
// Domain Types & Errors
// ============================================

export type InstallationKitStatus = "active" | "inactive" | "discontinued"

export type InstallationKitComponent = {
  name: string
  quantity: number
  productId?: string
}

export type InstallationKitInput = {
  name: string
  description?: string
  price: number
  components: InstallationKitComponent[]
  features?: string[]
  warranty?: string
  installationIncluded?: boolean
  status?: InstallationKitStatus
}

export type InstallationKitListParams = {
  status?: string
  search?: string
  page: number
  limit: number
}

export function assertValidInstallationKitInput(
  input: unknown
): asserts input is InstallationKitInput {
  if (!input || typeof input !== "object") {
    throw new InstallationKitValidationError("INVALID_INPUT", "Datos inválidos")
  }
  const data = input as Record<string, unknown>
  if (!data.name || typeof data.name !== "string" || !data.name.trim()) {
    throw new InstallationKitValidationError("INVALID_NAME", "El nombre es requerido")
  }
  if (typeof data.price !== "number" || data.price < 0) {
    throw new InstallationKitValidationError(
      "INVALID_PRICE",
      "El precio debe ser mayor o igual a 0"
    )
  }
  if (!Array.isArray(data.components) || data.components.length === 0) {
    throw new InstallationKitValidationError(
      "INVALID_COMPONENTS",
      "Debe haber al menos un componente"
    )
  }
}

export function assertValidInstallationKitListParams(
  input: unknown
): asserts input is InstallationKitListParams {
  if (!input || typeof input !== "object") {
    throw new InstallationKitValidationError("INVALID_INPUT", "Datos inválidos")
  }
  const data = input as Record<string, unknown>
  if (typeof data.page !== "number" || data.page < 1) {
    throw new InstallationKitValidationError(
      "INVALID_PAGE",
      "La página debe ser un número positivo"
    )
  }
  if (typeof data.limit !== "number" || data.limit < 1) {
    throw new InstallationKitValidationError(
      "INVALID_LIMIT",
      "El límite debe ser un número positivo"
    )
  }
}

export class InstallationKitValidationError extends Error {
  constructor(public code: string, public message: string) {
    super(message)
    this.name = "InstallationKitValidationError"
  }
}

export class InstallationKitNotFoundError extends Error {
  constructor() {
    super("Kit de instalación no encontrado")
    this.name = "InstallationKitNotFoundError"
  }
}

export function isInstallationKitDomainError(
  error: unknown
): error is InstallationKitValidationError {
  return error instanceof InstallationKitValidationError
}

export function isInstallationKitNotFoundError(
  error: unknown
): error is InstallationKitNotFoundError {
  return error instanceof InstallationKitNotFoundError
}

export function isInstallationKitAlreadyUsedError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes("tiene instalaciones asociadas")
  )
}