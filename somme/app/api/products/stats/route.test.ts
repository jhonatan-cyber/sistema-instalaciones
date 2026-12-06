import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getProductStatsMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/products/interface/api/products", () => ({
  getProductStatsWithMetrics: getProductStatsMock,
}))

describe("GET /api/products/stats", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getProductStatsMock.mockResolvedValue({ total: 4, active: 3, lowStock: 1, inventoryValue: 500 })
  })

  it("applies the same inventory filters to global statistics", async () => {
    const { GET } = await import("./route")
    const response = await GET(new Request(
      "http://localhost/api/products/stats?search=grabador&categoryId=cat-1&subcategoryId=sub-1&supplierId=sup-1&brandId=brand-1&branchId=branch-1",
    ) as NextRequest)

    expect(response.status).toBe(200)
    expect(getProductStatsMock).toHaveBeenCalledWith({
      search: "grabador",
      categoryId: "cat-1",
      subcategoryId: "sub-1",
      supplierId: "sup-1",
      brandId: "brand-1",
      branchId: "branch-1",
    })
  })
})
