import { applyInventoryStockAdjustment, applyInventoryStockAdjustments } from "../../infrastructure/prisma/stock-adjustments"

type InventoryDbClient = Parameters<typeof applyInventoryStockAdjustment>[0]
type InventoryStockAdjustmentInput = Parameters<typeof applyInventoryStockAdjustment>[1]

export async function adjustProductStockWithPrisma(
  tx: InventoryDbClient,
  input: InventoryStockAdjustmentInput,
) {
  return applyInventoryStockAdjustment(tx, input)
}

export async function adjustProductsStockWithPrisma(
  tx: InventoryDbClient,
  inputs: InventoryStockAdjustmentInput[],
) {
  return applyInventoryStockAdjustments(tx, inputs)
}
