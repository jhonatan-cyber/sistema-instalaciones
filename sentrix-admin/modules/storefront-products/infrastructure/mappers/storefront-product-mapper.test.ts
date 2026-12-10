import { describe, expect, it } from "vitest"
import { resolveStorefrontImageUrl } from "./storefront-product-mapper"

describe("resolveStorefrontImageUrl", () => {
  const baseUrl = "https://somme.test"

  it("keeps public image paths served from the public img directory", () => {
    expect(resolveStorefrontImageUrl("/img/products/a.webp", baseUrl)).toBe(
      "https://somme.test/img/products/a.webp",
    )
    expect(resolveStorefrontImageUrl("/img/brands/logo.png", baseUrl)).toBe(
      "https://somme.test/img/brands/logo.png",
    )
  })

  it("maps legacy public upload paths to the public img directory", () => {
    expect(resolveStorefrontImageUrl("/api/uploads/files/products/a.webp", baseUrl)).toBe(
      "https://somme.test/img/products/a.webp",
    )
    expect(resolveStorefrontImageUrl("/api/uploads/files/ads/banner.webp", baseUrl)).toBe(
      "https://somme.test/img/ads/banner.webp",
    )
    expect(resolveStorefrontImageUrl("/api/uploads/files/slides/hero.webp", baseUrl)).toBe(
      "https://somme.test/img/slide/hero.webp",
    )
  })

  it("keeps warranty files on the uploads endpoint instead of the public img directory", () => {
    expect(resolveStorefrontImageUrl("/img/warranties/a.webp", baseUrl)).toBe(
      "https://somme.test/api/uploads/files/warranties/a.webp",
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
