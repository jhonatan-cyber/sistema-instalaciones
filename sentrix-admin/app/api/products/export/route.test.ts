import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const listProductsForExportWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/products/interface/api/products", () => ({
  listProductsForExportWithPrisma: listProductsForExportWithPrismaMock,
}))

describe("/api/products/export", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("delegates export data retrieval to the products module", async () => {
    listProductsForExportWithPrismaMock.mockResolvedValueOnce([])

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/products/export?search=camara&categoryId=cat-1&supplierId=sup-1&branchId=branch-1",
      ) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(listProductsForExportWithPrismaMock).toHaveBeenCalledWith({
      search: "camara",
      categoryId: "cat-1",
      supplierId: "sup-1",
      branchId: "branch-1",
    })
  }, 15000)
})
