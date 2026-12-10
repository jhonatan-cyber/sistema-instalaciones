import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requireMobileProductWritePermissionMock = vi.fn()
const saveProductPhotoWithStorageMock = vi.fn()

vi.mock("../../_lib/product-permissions", () => ({
  requireMobileProductWritePermission: requireMobileProductWritePermissionMock,
}))

vi.mock("@/lib/api-permissions", () => ({
  isPermissionError: (result: unknown) => result instanceof Response,
}))

vi.mock("@/modules/uploads/interface/api/uploads", () => ({
  saveProductPhotoWithStorage: saveProductPhotoWithStorageMock,
}))

describe("mobile product photo upload API", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("uploads a selected image using mobile product permissions", async () => {
    requireMobileProductWritePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    saveProductPhotoWithStorageMock.mockResolvedValueOnce({ publicPath: "/img/products/photo.webp", filename: "photo.webp" })
    const formData = new FormData()
    formData.append("file", new Blob(["image"], { type: "image/jpeg" }), "photo.jpg")

    const { POST } = await import("./route")
    const response = await POST({ formData: async () => formData } as unknown as NextRequest)

    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ path: "/img/products/photo.webp", filename: "photo.webp" })
    expect(saveProductPhotoWithStorageMock).toHaveBeenCalledWith(expect.any(File))
  })

  it("rejects requests without an image file", async () => {
    requireMobileProductWritePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    const { POST } = await import("./route")
    const response = await POST({ formData: async () => new FormData() } as unknown as NextRequest)

    expect(response.status).toBe(400)
    expect(saveProductPhotoWithStorageMock).not.toHaveBeenCalled()
  })
})