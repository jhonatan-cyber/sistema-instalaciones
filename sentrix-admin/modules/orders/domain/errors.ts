/**
 * Order Domain Errors
 * Business logic errors for store orders
 */

export class OrderValidationError extends Error {
  constructor(public code: string, public message: string) {
    super(message)
    this.name = "OrderValidationError"
  }
}

export class OrderNotFoundError extends Error {
  constructor() {
    super("Orden no encontrada")
    this.name = "OrderNotFoundError"
  }
}

export class InsufficientStockError extends Error {
  constructor(public productName: string) {
    super(`No hay stock suficiente para ${productName}`)
    this.name = "InsufficientStockError"
  }
}

export class ProductNotFoundError extends Error {
  constructor(public productId: string) {
    super(`El producto ${productId} no existe o no esta disponible`)
    this.name = "ProductNotFoundError"
  }
}

export class PaymentStatusError extends Error {
  constructor(public code: string, public message: string) {
    super(message)
    this.name = "PaymentStatusError"
  }
}

export function isOrderDomainError(error: unknown): error is OrderValidationError {
  return error instanceof OrderValidationError
}

export function isOrderNotFoundError(error: unknown): error is OrderNotFoundError {
  return error instanceof OrderNotFoundError
}

export function isInsufficientStockError(error: unknown): error is InsufficientStockError {
  return error instanceof InsufficientStockError
}

export function isProductNotFoundError(error: unknown): error is ProductNotFoundError {
  return error instanceof ProductNotFoundError
}

export function isPaymentStatusError(error: unknown): error is PaymentStatusError {
  return error instanceof PaymentStatusError
}