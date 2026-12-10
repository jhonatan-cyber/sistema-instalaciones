export type StockEntryReason = 
  | "compra" 
  | "transferencia" 
  | "ajuste" 
  | "devolucion" 
  | "otro"

export type CreateStockEntryInput = {
  productId: string
  quantity: number
  reason: StockEntryReason
  notes?: string | null
  userId: string
  branchId: string | null
  originBranchId?: string | null
  purchasePrice?: number
  salePrice?: number
  paymentMethod?: "efectivo" | "transferencia" | "qr"
}

export function assertValidStockEntryInput(
  input: unknown,
): asserts input is CreateStockEntryInput {
  if (!input || typeof input !== "object") {
    throw new StockEntryDomainError("INVALID_INPUT", "Datos inválidos")
  }

  const data = input as Record<string, unknown>

  if (!data.productId || typeof data.productId !== "string") {
    throw new StockEntryDomainError("INVALID_PRODUCT", "El producto es requerido")
  }

  if (!data.quantity || typeof data.quantity !== "number") {
    throw new StockEntryDomainError("INVALID_QUANTITY", "La cantidad es requerida")
  }

  if (!data.reason || typeof data.reason !== "string") {
    throw new StockEntryDomainError("INVALID_REASON", "La razón es requerida")
  }

  if (!data.userId || typeof data.userId !== "string") {
    throw new StockEntryDomainError("INVALID_USER", "El usuario es requerido")
  }
}

export class StockEntryDomainError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "StockEntryDomainError"
  }
}

export function isStockEntryDomainError(error: unknown): error is StockEntryDomainError {
  return error instanceof StockEntryDomainError
}

export class StockEntryNotFoundError extends Error {
  constructor(id: string) {
    super(`Entrada de stock no encontrada: ${id}`)
    this.name = "StockEntryNotFoundError"
  }
}