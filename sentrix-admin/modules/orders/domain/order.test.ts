import { describe, expect, it } from "vitest"
import {
  ALLOWED_PAYMENT_STATUSES,
  assertValidOrderInput,
  buildOrderLines,
  buildStockAllocation,
} from "./order"
import { InsufficientStockError, OrderValidationError } from "./errors"

describe("orders domain", () => {
  describe("buildStockAllocation", () => {
    it("distributes quantity across entries without overshooting the requested amount", () => {
      const allocations = buildStockAllocation(
        [
          { id: "inventory-1", stock: 3 },
          { id: "inventory-2", stock: 10 },
        ],
        5,
      )

      expect(allocations).toEqual([
        { id: "inventory-2", quantity: 5 },
      ])
      expect(allocations.reduce((sum, allocation) => sum + allocation.quantity, 0)).toBe(5)
    })

    it("throws when there is not enough stock to satisfy the request", () => {
      expect(() =>
        buildStockAllocation(
          [
            { id: "inventory-1", stock: 1 },
            { id: "inventory-2", stock: 1 },
          ],
          3,
        ),
      ).toThrow(InsufficientStockError)
    })
  })

  describe("assertValidOrderInput", () => {
    const validOrder = {
      customer: {
        name: "Cliente Demo",
        email: "cliente@example.com",
        phone: "70000000",
        address: "Av. Demo 123",
      },
      items: [{ productId: "prod-1", quantity: 2 }],
      tax: 10,
      discount: 5,
      deliveryMethod: "delivery",
      paymentMethod: "qr",
      notes: "Entregar por la tarde",
    }

    it("accepts a valid payload", () => {
      expect(() => assertValidOrderInput(validOrder)).not.toThrow()
    })

    it("rejects invalid emails", () => {
      expect(() =>
        assertValidOrderInput({
          ...validOrder,
          customer: { ...validOrder.customer, email: "correo-invalido" },
        }),
      ).toThrow(OrderValidationError)
    })

    it("rejects unsupported delivery methods", () => {
      expect(() =>
        assertValidOrderInput({
          ...validOrder,
          deliveryMethod: "express",
        }),
      ).toThrow(OrderValidationError)
    })

    it("rejects unsupported payment methods", () => {
      expect(() =>
        assertValidOrderInput({
          ...validOrder,
          paymentMethod: "card",
        }),
      ).toThrow(OrderValidationError)
    })

    it("requires integer quantities", () => {
      expect(() =>
        assertValidOrderInput({
          ...validOrder,
          items: [{ productId: "prod-1", quantity: 1.5 }],
        }),
      ).toThrow(OrderValidationError)
    })
  })

  it("keeps pending as an allowed payment status for backward compatibility", () => {
    expect(ALLOWED_PAYMENT_STATUSES.has("pending")).toBe(true)
  })

  it("can build storefront order lines without enforcing stock at creation time", () => {
    const lines = buildOrderLines(
      {
        customer: {
          name: "Cliente Demo",
          email: "cliente@example.com",
          phone: "70000000",
          address: "Av. Demo 123",
        },
        items: [{ productId: "catalog-1", quantity: 3 }],
        tax: 0,
        discount: 0,
        deliveryMethod: "pickup",
        paymentMethod: "cash",
      },
      [
        {
          id: "catalog-1",
          name: "Producto demo",
          code: "PROD-1",
          photo: null,
          photos: [],
          salePrice: 20,
          inventories: [{ id: "inv-1", stock: 0, status: "active" }],
        },
      ],
      { enforceStock: false },
    )

    expect(lines).toHaveLength(1)
    expect(lines[0]?.subtotal).toBe(60)
  })
})
