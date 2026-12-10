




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


    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + ttlMinutes)

    const reservationId = `res-${product.id}-${Date.now()}`



    return {
      reservationId,
      expiresAt,
      quantity,
    }
  }





  async releaseReservation(): Promise<void> {


  }
}
