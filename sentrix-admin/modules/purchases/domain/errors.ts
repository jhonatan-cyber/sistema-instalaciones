export class PurchaseDomainError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = "PurchaseDomainError"
  }
}
