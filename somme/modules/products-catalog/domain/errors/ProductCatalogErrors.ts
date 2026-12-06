export class ProductNotFoundError extends Error {
  constructor(productId: string) {
    super(`Product with ID "${productId}" not found`)
    this.name = "ProductNotFoundError"
  }
}

export class DuplicateCodeError extends Error {
  constructor(code: string) {
    super(`Product with code "${code}" already exists`)
    this.name = "DuplicateCodeError"
  }
}

export class InvalidProductDataError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "InvalidProductDataError"
  }
}

export class CatalogSyncError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message)
    this.name = "CatalogSyncError"
  }
}

export class PricingError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "PricingError"
  }
}