import { describe, expect, it } from "vitest"
import { resolveStorefrontImageUrl } from "./storefront-product-mapper"

describe("resolveStorefrontImageUrl", () => {
  const baseUrl = "https://somme.test"

  it("maps public upload paths to the safe uploads endpoint", () => {
    expect(resolveStorefrontImageUrl("/img/products/a.webp", baseUrl)).toBe(
      "https://somme.test/api/uploads/files/products/a.webp",
    )
    expect(resolveStorefrontImageUrl("/img/brands/logo.png", baseUrl)).toBe(
      "https://somme.test/api/uploads/files/brands/logo.png",
    )
  })

  it("preserves already-safe upload paths", () => {
    expect(resolveStorefrontImageUrl("/api/uploads/files/products/a.webp", baseUrl)).toBe(
      "https://somme.test/api/uploads/files/products/a.webp",
    )
  })

  it("normalizes absolute URLs with mixed-case protocol and trims spaces", () => {
    expect(resolveStorefrontImageUrl("  Https://example.com/logo.png  ", baseUrl)).toBe(
      "https://example.com/logo.png",
    )
  })

  it("returns null for empty values", () => {
    expect(resolveStorefrontImageUrl("   ", baseUrl)).toBeNull()
    expect(resolveStorefrontImageUrl(null, baseUrl)).toBeNull()
  })
})
