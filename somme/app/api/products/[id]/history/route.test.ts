import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getProductHistoryWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/products/interface/api/products", () => ({
  getProductHistoryWithPrisma: getProductHistoryWithPrismaMock,
}))

describe("/api/products/[id]/history", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates history retrieval to the products module", async () => {
    getProductHistoryWithPrismaMock.mockResolvedValueOnce([
      { id: "entry-1", title: "Entrada" },
    ])

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/products/product-1/history") as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      data: [{ id: "entry-1", title: "Entrada" }],
    })
    expect(getProductHistoryWithPrismaMock).toHaveBeenCalledWith("product-1")
  })
})
