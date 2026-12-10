import { describe, expect, it } from "vitest"
import {
  createCanonicalCompatibilityPairs,
  normalizeCompatibleProductIds,
  ProductCompatibilityInputError,
} from "./domain"

describe("product compatibility domain", () => {
  it("removes duplicate identifiers when normalizing selections", () => {
    expect(normalizeCompatibleProductIds("camera", ["nvr", "nvr", "disk"])).toEqual([
      "nvr",
      "disk",
    ])
  })

  it("rejects invalid selections and self-compatibility", () => {
    expect(() => normalizeCompatibleProductIds("camera", "nvr")).toThrow(ProductCompatibilityInputError)
    expect(() => normalizeCompatibleProductIds("camera", ["camera"])).toThrow(ProductCompatibilityInputError)
    expect(() => normalizeCompatibleProductIds("camera", Array(101).fill("nvr"))).toThrow(ProductCompatibilityInputError)
  })

  it("stores each symmetric relationship in one canonical order", () => {
    expect(createCanonicalCompatibilityPairs("camera", ["nvr", "disk"])).toEqual([
      { productId: "camera", compatibleProductId: "nvr" },
      { productId: "camera", compatibleProductId: "disk" },
    ])
    expect(createCanonicalCompatibilityPairs("nvr", ["camera"])).toEqual([
      { productId: "camera", compatibleProductId: "nvr" },
    ])
  })
})