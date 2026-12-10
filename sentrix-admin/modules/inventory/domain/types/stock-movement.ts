/**
 * Stock Movement Domain Types
 * Pure domain types - NO framework imports
 */

export type StockAdjustmentReason = "withdrawal" | "transfer" | "adjustment" | "sale"

export interface StockAdjustmentResult {
  success: boolean
  newStock: number
  adjustmentId: string
}

export interface ReservationResult {
  reservationId: string
  expiresAt: Date
  quantity: number
}

export interface StockInfo {
  productId: string
  catalogProductId: string
  branchId: string
  stock: number
}
