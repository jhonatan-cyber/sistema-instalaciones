import { describe, expect, it } from "vitest"
import {
  assertValidCreatePurchaseInput,
  isUuidLike,
} from "./create-purchase"

describe("create purchase domain", () => {
  it("validates a basic purchase payload", () => {
    expect(() =>
      assertValidCreatePurchaseInput({
        date: "2026-04-24",
        supplierId: "supplier-1",
        buyerUserId: "buyer-1",
        branchId: "branch-1",
        items: [{ productId: "product-1", quantity: 1, price: 10, subtotal: 10 }],
        subtotal: 10,
        total: 10,
        paymentMethod: "efectivo",
      }),
    ).not.toThrow()
  })

  it("requires at least one item", () => {
    expect(() =>
      assertValidCreatePurchaseInput({
        date: "2026-04-24",
        supplierId: "supplier-1",
        buyerUserId: "buyer-1",
        branchId: "branch-1",
        items: [],
        subtotal: 0,
        total: 0,
        paymentMethod: "efectivo",
      }),
    ).toThrow("Debe agregar al menos un producto")
  })

  it("detects uuid-like ids", () => {
    expect(isUuidLike("12345678-1234-1234-1234-123456789012")).toBe(true)
    expect(isUuidLike("supplier-name")).toBe(false)
  })
})
