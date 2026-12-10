import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const importProductImagesWithAiMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/ai/interface/api/ai", () => ({
  importProductImagesWithAi: importProductImagesWithAiMock,
}))

describe("/api/ai/import-product-images", () => {
  it("delegates product image import to the ai module", async () => {
    importProductImagesWithAiMock.mockResolvedValueOnce({ imported: [] })
    const { POST } = await import("./route")
    const body = {
      productName: "Camara",
      candidates: [{ imageUrl: "https://example.com/a.png" }],
    }
    const response = await POST(new Request("http://localhost/api/ai/import-product-images", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }) as unknown as NextRequest)
    expect(response.status).toBe(200)
    expect(importProductImagesWithAiMock).toHaveBeenCalledWith(body)
  })
})
