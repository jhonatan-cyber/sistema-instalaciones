import type { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"

const suggestProductImagesWithAiMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/ai/interface/api/ai", () => ({
  suggestProductImagesWithAi: suggestProductImagesWithAiMock,
}))

describe("/api/ai/suggest-product-images", () => {
  it("delegates product image suggestions to the ai module", async () => {
    suggestProductImagesWithAiMock.mockResolvedValueOnce({ suggestions: [] })
    const { POST } = await import("./route")
    const body = { name: "Camara", brandName: "Hikvision" }
    const response = await POST(new Request("http://localhost/api/ai/suggest-product-images", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }) as unknown as NextRequest)
    expect(response.status).toBe(200)
    expect(suggestProductImagesWithAiMock).toHaveBeenCalledWith(body)
  })
})
