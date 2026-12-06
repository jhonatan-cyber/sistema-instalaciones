export type WithdrawalStatus = "pending" | "completed" | "cancelled"

export type CreateWithdrawalInput = {
  products: Array<{
    productId: string
    quantity: number
  }>
  userId: string
  deliveredByUserId?: string | null
  reason: string
  notes?: string | null
  branchId: string
  status?: WithdrawalStatus
}

export type UpdateWithdrawalInput = {
  products?: Array<{
    productId: string
    quantity: number
  }>
  userId: string
  reason?: string
  notes?: string | null
  status?: WithdrawalStatus
}

export function assertValidWithdrawalInput(
  input: unknown,
): asserts input is CreateWithdrawalInput {
  if (!input || typeof input !== "object") {
    throw new WithdrawalDomainError("INVALID_INPUT", "Datos inválidos")
  }

  const data = input as Record<string, unknown>

  if (!data.products || !Array.isArray(data.products) || data.products.length === 0) {
    throw new WithdrawalDomainError("INVALID_PRODUCTS", "Al menos un producto es requerido")
  }

  if (!data.userId || typeof data.userId !== "string") {
    throw new WithdrawalDomainError("INVALID_USER", "El usuario es requerido")
  }

  if (!data.reason || typeof data.reason !== "string") {
    throw new WithdrawalDomainError("INVALID_REASON", "La razón es requerida")
  }

  if (!data.branchId || typeof data.branchId !== "string") {
    throw new WithdrawalDomainError("INVALID_BRANCH", "La sucursal es requerida")
  }
}

export class WithdrawalDomainError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "WithdrawalDomainError"
  }
}

export function isWithdrawalDomainError(error: unknown): error is WithdrawalDomainError {
  return error instanceof WithdrawalDomainError
}
