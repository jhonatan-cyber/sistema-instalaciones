import { describe, expect, it } from "vitest"
import { normalizeStorefrontOrderPayload } from "./storefront-order-mapper"

const validPayload = {
  idempotencyKey: "checkout_12345678",
  customer: { name: "Cliente", email: "cliente@example.com", phone: "70000000", address: "Calle 1" },
  items: [{ product_id: "product-1", quantity: 1 }],
  deliveryMethod: "delivery",
  paymentMethod: "qr",
}

describe("normalizeStorefrontOrderPayload", () => {
  it("never trusts storefront tax or discount values", () => {
    const result = normalizeStorefrontOrderPayload({ ...validPayload, tax: 500, discount: 999_999 })
    expect(result.tax).toBe(0)
    expect(result.discount).toBe(0)
  })

  it("rejects vouchers larger than 5 MB", () => {
    expect(() => normalizeStorefrontOrderPayload({
      ...validPayload,
      voucherImage: {
        fileName: "voucher.png",
        mimeType: "image/png",
        size: 5 * 1024 * 1024 + 1,
        dataBase64: "a",
      },
    })).toThrow("5 MB")
  })

  it("rejects unsupported voucher MIME types", () => {
    expect(() => normalizeStorefrontOrderPayload({
      ...validPayload,
      voucherImage: {
        fileName: "voucher.svg",
        mimeType: "image/svg+xml",
        size: 100,
        dataBase64: "PHN2Zz4=",
      },
    })).toThrow("JPG, PNG o WEBP")
  })
})
