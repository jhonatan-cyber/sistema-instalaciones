export type ClientInput = {
  firstName: string
  lastName: string
  ci?: string | null
  phone?: string | null
  address?: string | null
  creditLimit?: number
}

export function assertValidClientInput(input: unknown): asserts input is ClientInput {
  if (!input || typeof input !== "object") {
    throw new ClientValidationError("INVALID_INPUT", "Datos inválidos")
  }
  const data = input as Record<string, unknown>
  if (!data.firstName || typeof data.firstName !== "string" || !data.firstName.trim()) {
    throw new ClientValidationError("INVALID_FIRST_NAME", "El nombre es requerido")
  }
  if (!data.lastName || typeof data.lastName !== "string" || !data.lastName.trim()) {
    throw new ClientValidationError("INVALID_LAST_NAME", "El apellido es requerido")
  }
}

export class ClientValidationError extends Error {
  constructor(public code: string, public message: string) {
    super(message)
    this.name = "ClientValidationError"
  }
}

export class ClientNotFoundError extends Error {
  constructor() {
    super("Cliente no encontrado")
    this.name = "ClientNotFoundError"
  }
}

export class ClientHasAssociationsError extends Error {
  constructor() {
    super("No se puede eliminar el cliente porque tiene ventas o cotizaciones asociadas")
    this.name = "ClientHasAssociationsError"
  }
}

export function isClientDomainError(error: unknown): error is ClientValidationError {
  return error instanceof ClientValidationError
}