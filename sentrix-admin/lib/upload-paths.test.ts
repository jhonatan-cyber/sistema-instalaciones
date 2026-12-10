import { describe, expect, it } from "vitest"
import { toPublicUploadPath } from "./upload-paths"

describe("toPublicUploadPath", () => {
  it("serves legacy absolute and CDN public image URLs from the local img directory", () => {
    expect(toPublicUploadPath("https://dashboard.example.com/api/uploads/files/products/item.webp"))
      .toBe("/img/products/item.webp")
    expect(toPublicUploadPath("https://images.example.com/products/item.webp"))
      .toBe("/img/products/item.webp")
    expect(toPublicUploadPath("/api/uploads/files/slides/hero.webp"))
      .toBe("/img/slide/hero.webp")
  })

  it("keeps private warranty files on their protected uploads endpoint", () => {
    expect(toPublicUploadPath("/api/uploads/files/warranties/contract.pdf"))
      .toBe("/api/uploads/files/warranties/contract.pdf")
  })
})