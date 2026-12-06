import { describe, expect, it, vi } from "vitest"

const listPublicAssetsWithStorageMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/uploads/interface/api/uploads", () => ({
  listPublicAssetsWithStorage: listPublicAssetsWithStorageMock,
}))

describe("/api/products/assets", () => {
  it("delegates product asset listing to uploads module", async () => {
    listPublicAssetsWithStorageMock.mockResolvedValueOnce([])
    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/products/assets"))
    expect(response.status).toBe(200)
    expect(listPublicAssetsWithStorageMock).toHaveBeenCalledWith("products")
  })
})
