import { InventoryDomainError } from "@/modules/inventory/domain/errors"

export class InsufficientStockError extends InventoryDomainError {
  constructor(
    public readonly catalogProductId: string,
    public readonly branchId: string,
    public readonly requested: number,
    public readonly available: number,
  ) {
    super(
      `Insufficient stock for product ${catalogProductId} at branch ${branchId}: requested ${requested}, available ${available}`,
    )
  }
}

export class ReservationExpiredError extends InventoryDomainError {
  constructor(public readonly reservationId: string) {
    super(`Reservation ${reservationId} has expired`)
  }
}

export class StockNegativeError extends InventoryDomainError {
  constructor(
    public readonly productId: string,
    public readonly branchId: string,
    public readonly attemptedValue: number,
  ) {
    super(
      `Stock would become negative for product ${productId} at branch ${branchId}: attempted value ${attemptedValue}`,
    )
  }
}