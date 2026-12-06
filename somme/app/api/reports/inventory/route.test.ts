import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getReportsInventoryWithPrismaMock = vi.fn()
const requirePermissionMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (r: unknown) => r instanceof Error && "status" in r,
}))

vi.mock("@/modules/reports/interface/api/get-reports-inventory", () => ({
  getReportsInventoryWithPrisma: getReportsInventoryWithPrismaMock,
}))

describe("/api/reports/inventory", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns inventory report through the adapter", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    getReportsInventoryWithPrismaMock.mockResolvedValueOnce({
      totalProducts: 1,
      totalValue: 10,
      totalSaleValue: 20,
      potentialProfit: 10,
      lowStockCount: 0,
      outOfStockCount: 0,
      productsByCategory: [],
      productsByBranch: [],
      lowStockProducts: [],
      outOfStockProducts: [],
      rotation: [],
      productList: [],
    })

    const { GET } = await import("./route")
    const response = await GET(
      new Request(
        "http://localhost/api/reports/inventory?branchId=branch-1&categoryId=category-1",
      ) as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      totalProducts: 1,
      totalValue: 10,
      totalSaleValue: 20,
      potentialProfit: 10,
      lowStockCount: 0,
      outOfStockCount: 0,
      productsByCategory: [],
      productsByBranch: [],
      lowStockProducts: [],
      outOfStockProducts: [],
      rotation: [],
      productList: [],
    })
    expect(getReportsInventoryWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      branchId: "branch-1",
      categoryId: "category-1",
      compare: false,
    })
  })
})
