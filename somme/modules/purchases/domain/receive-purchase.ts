import { z } from "zod"
import { PurchaseDomainError } from "./errors"

export const ReceivePurchaseSchema = z.object({
  items: z.array(z.object({
    purchaseItemId: z.string().min(1),
    quantity: z.number().int().positive(),
  })).min(1),
})

export type ReceivePurchaseInput = z.infer<typeof ReceivePurchaseSchema>

export function validateReceiptQuantities(
  input: ReceivePurchaseInput,
  items: Array<{ id: string; quantity: number; receivedQuantity: number }>,
) {
  const seen = new Set<string>()
  for (const receipt of input.items) {
    if (seen.has(receipt.purchaseItemId)) {
      throw new PurchaseDomainError("No se puede repetir un producto en la recepción")
    }
    seen.add(receipt.purchaseItemId)
    const item = items.find((candidate) => candidate.id === receipt.purchaseItemId)
    if (!item) throw new PurchaseDomainError("Producto de compra no encontrado", 404)
    if (receipt.quantity > item.quantity - item.receivedQuantity) {
      throw new PurchaseDomainError("La cantidad recibida excede la cantidad pendiente")
    }
  }
}

export function getReceiptStatus(
  items: Array<{ quantity: number; receivedQuantity: number }>,
) {
  return items.every((item) => item.receivedQuantity === item.quantity)
    ? "recibida"
    : "parcial"
}
