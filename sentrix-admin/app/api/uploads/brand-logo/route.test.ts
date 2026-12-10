import { describe, expect, it, vi } from "vitest"

const saveBrandLogoWithStorageMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/uploads/interface/api/uploads", () => ({
  saveBrandLogoWithStorage: saveBrandLogoWithStorageMock,
}))

describe("/api/uploads/brand-logo", () => {
  it("delegates brand logo uploads to the uploads module", async () => {
    saveBrandLogoWithStorageMock.mockResolvedValueOnce({ publicPath: "/img/brands/a.webp" })
    const file = new File(["a"], "a.png", { type: "image/png" })
    const form = new FormData()
    form.set("file", file)
    const { POST } = await import("./route")
    const response = await POST({
      formData: vi.fn(async () => form),
    } as unknown as Request)
    expect(response.status).toBe(200)
    expect(saveBrandLogoWithStorageMock).toHaveBeenCalled()
  })
})
