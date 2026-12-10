/**
 * Storefront Product Domain Errors
 * Custom error types for storefront product operations
 */

export class StorefrontProductError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = "StorefrontProductError"
  }
}

export class StorefrontProductNotFoundError extends StorefrontProductError {
  constructor(productId?: string) {
    super(
      "PRODUCT_NOT_FOUND",
      productId ? `Producto ${productId} no disponible` : "Producto no disponible",
    )
    this.name = "StorefrontProductNotFoundError"
  }
}

export class StorefrontProductValidationError extends StorefrontProductError {
  constructor(code: string, message: string) {
    super(code, message)
    this.name = "StorefrontProductValidationError"
  }
}

export function isStorefrontProductError(error: unknown): error is StorefrontProductError {
  return error instanceof StorefrontProductError
}