export class StockTransferDomainError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "StockTransferDomainError"
  }
}