import { describe, expect, it } from "vitest"
import { getReceiptStatus, validateReceiptQuantities } from "./receive-purchase"

const items = [
  { id: "item-1", quantity: 5, receivedQuantity: 2 },
  { id: "item-2", quantity: 3, receivedQuantity: 0 },
]

describe("receive purchase", () => {
  it("valida únicamente cantidades pendientes", () => {
    expect(() => validateReceiptQuantities({
      items: [{ purchaseItemId: "item-1", quantity: 3 }],
    }, items)).not.toThrow()
    expect(() => validateReceiptQuantities({
      items: [{ purchaseItemId: "item-1", quantity: 4 }],
    }, items)).toThrow("excede la cantidad pendiente")
  })

  it("no permite repetir un ítem", () => {
    expect(() => validateReceiptQuantities({ items: [
      { purchaseItemId: "item-1", quantity: 1 },
      { purchaseItemId: "item-1", quantity: 1 },
    ] }, items)).toThrow("repetir")
  })

  it("deriva parcial o recibida desde las cantidades acumuladas", () => {
    expect(getReceiptStatus(items)).toBe("parcial")
    expect(getReceiptStatus([
      { quantity: 5, receivedQuantity: 5 },
      { quantity: 3, receivedQuantity: 3 },
    ])).toBe("recibida")
  })
})
