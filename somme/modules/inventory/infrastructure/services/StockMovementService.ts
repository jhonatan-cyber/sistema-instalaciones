/**
 * Stock Movement Infrastructure Service
 * Implements stock validation and adjustment logic with Prisma
 */

import type { PrismaClient } from "@prisma/client"
import { applyInventoryStockAdjustment } from "@/modules/inventory/infrastructure/prisma/stock-adjustments"
import {
  InsufficientStockError,
  StockNegativeError,
} from "@/modules/inventory/domain/errors/StockMovementErrors"
import type {
  StockAdjustmentReason,
  StockAdjustmentResult,
  ReservationResult,
} from "@/modules/inventory/domain/types/stock-movement"

type InventoryTx = import("@prisma/client").Prisma.TransactionClient | PrismaClient

export class StockMovementService {
  constructor(private readonly tx: InventoryTx) {}

  /**
   * Validates if sufficient stock is available for a given product at a branch.
   * Returns true if stock >= quantity, false otherwise.
   */
  async validateStockAvailability(
    catalogProductId: string,
    branchId: string,
    quantity: number,
  ): Promise<boolean> {
    const product = await this.tx.product.findFirst({
      where: {
        catalogProductId,
        branchId,
      },
      select: {
        id: true,
        stock: true,
      },
    })

    if (!product) {
      return false
    }

    return product.stock >= quantity
  }

  /**
   * Adjusts stock for a product by the given delta.
   * Throws StockNegativeError if stock would become negative.
   */
  async adjustStock(
    catalogProductId: string,
    branchId: string | null,
    delta: number,
    reason: StockAdjustmentReason,
  ): Promise<StockAdjustmentResult> {
    if (!branchId) {
      throw new InsufficientStockError(
        catalogProductId,
        "",
        delta,
        0,
      )
    }

    const product = await this.tx.product.findFirst({
      where: {
        catalogProductId,
        branchId,
      },
      select: {
        id: true,
        stock: true,
        name: true,
      },
    })

    if (!product) {
      throw new InsufficientStockError(
        catalogProductId,
        branchId,
        delta,
        0,
      )
    }

    // Check if stock would go negative for negative deltas
    if (delta < 0 && product.stock + delta < 0) {
      throw new StockNegativeError(
        product.id,
        branchId,
        product.stock + delta,
      )
    }

    const adjustedProduct = await applyInventoryStockAdjustment(this.tx, {
      productId: product.id,
      delta,
    })

    return {
      success: true,
      newStock: adjustedProduct.stock,
      adjustmentId: `${product.id}-${reason}-${Date.now()}`,
    }
  }

  /**
   * Reserves stock for a product with a time-to-live.
   * Returns a reservation result with expiration time.
   */
  async reserveStock(
    catalogProductId: string,
    branchId: string,
    quantity: number,
    ttlMinutes: number = 30,
  ): Promise<ReservationResult> {
    const product = await this.tx.product.findFirst({
      where: {
        catalogProductId,
        branchId,
      },
      select: {
        id: true,
        stock: true,
      },
    })

    if (!product || product.stock < quantity) {
      throw new InsufficientStockError(
        catalogProductId,
        branchId,
        quantity,
        product?.stock ?? 0,
      )
    }

    // Create stock reservation (simplified - uses expiration timestamp)
    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + ttlMinutes)

    const reservationId = `res-${product.id}-${Date.now()}`

    // Store reservation in memory (in production, this would be a database table)
    // For now, return the reservation info
    return {
      reservationId,
      expiresAt,
      quantity,
    }
  }

  /**
   * Releases a previously reserved stock.
   * Note: In this simplified implementation, reservations are not persisted.
   */
  async releaseReservation(_reservationId: string): Promise<void> {
    // Reservation logic would go here
    // For now, this is a no-op as we're not persisting reservations
  }
}
