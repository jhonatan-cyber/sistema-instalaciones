import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const saveProductPhotoWithStorageMock = vi.fn()
const requirePermissionMock = vi.fn()

vi.mock("@/modules/uploads/interface/api/uploads", () => ({
  saveProductPhotoWithStorage: saveProductPhotoWithStorageMock,
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Error && "status" in r,
}))

describe("/api/uploads/product-photo", () => {
  it("delegates product photo uploads to the uploads module", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    saveProductPhotoWithStorageMock.mockResolvedValueOnce({
      publicPath: "/img/products/a.webp",
      filename: "a.webp",
    })
    const form = new FormData()
    form.set("file", new File(["a"], "a.png", { type: "image/png" }))
    const { POST } = await import("./route")
    const response = await POST({
      formData: vi.fn(async () => form),
    } as unknown as NextRequest)
    expect(response.status).toBe(200)
    expect(saveProductPhotoWithStorageMock).toHaveBeenCalled()
  })
})
