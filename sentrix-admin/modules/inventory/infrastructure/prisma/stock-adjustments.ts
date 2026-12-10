import type { Prisma, PrismaClient } from "@prisma/client"
import { adjustCatalogProductStock } from "@/modules/products-catalog/infrastructure/prisma/stock-movements"

type InventoryTx = Prisma.TransactionClient | PrismaClient

export interface InventoryStockAdjustmentInput {
  productId: string
  delta: number
  purchasePrice?: number
  salePrice?: number
  branchId?: string | null;
  requireActive?: boolean;
}

export async function applyInventoryStockAdjustment(
  tx: InventoryTx,
  input: InventoryStockAdjustmentInput,
) {
  return adjustCatalogProductStock(tx, input.productId, input.delta, {
    purchasePrice: input.purchasePrice,
    salePrice: input.salePrice,
    branchId: input.branchId,
    requireActive: input.requireActive,
  });
}

export async function applyInventoryStockAdjustments(
  tx: InventoryTx,
  inputs: InventoryStockAdjustmentInput[],
) {
  for (const input of inputs) {
    await applyInventoryStockAdjustment(tx, input)
  }
}
