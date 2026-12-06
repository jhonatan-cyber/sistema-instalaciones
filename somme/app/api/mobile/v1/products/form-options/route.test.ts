import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requireProductReadPermissionMock = vi.fn()
const brandFindManyMock = vi.fn()
const supplierFindManyMock = vi.fn()
const getCustomerPriceMultiplierMock = vi.fn()

vi.mock("@/lib/server/product-access", () => ({
  requireProductReadPermission: requireProductReadPermissionMock,
}))

vi.mock("@/lib/api-permissions", () => ({
  isPermissionError: (result: unknown) => result instanceof Response,
}))

vi.mock("@/lib/prisma", () => ({
  prisma: {
    brand: { findMany: brandFindManyMock },
    supplier: { findMany: supplierFindManyMock },
  },
}))

vi.mock("@/lib/server/product-pricing", () => ({
  getCustomerPriceMultiplier: getCustomerPriceMultiplierMock,
}))

describe("mobile product form options API", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns active brands, suppliers, and the configured customer price multiplier", async () => {
    requireProductReadPermissionMock.mockResolvedValueOnce({ userId: "user-1" })
    brandFindManyMock.mockResolvedValueOnce([{ id: "brand-1", name: "Dahua" }])
    supplierFindManyMock.mockResolvedValueOnce([{ id: "supplier-1", name: "Proveedor" }])
    getCustomerPriceMultiplierMock.mockResolvedValueOnce(1.2)

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/mobile/v1/products/form-options") as unknown as NextRequest)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      brands: [{ id: "brand-1", name: "Dahua" }],
      suppliers: [{ id: "supplier-1", name: "Proveedor" }],
      customerPriceMultiplier: 1.2,
    })
    expect(brandFindManyMock).toHaveBeenCalledWith(expect.objectContaining({ where: { active: true } }))
    expect(supplierFindManyMock).toHaveBeenCalledWith(expect.objectContaining({ where: { active: true } }))
  })

  it("returns the product read permission response without querying option data", async () => {
    requireProductReadPermissionMock.mockResolvedValueOnce(Response.json({ error: "Forbidden" }, { status: 403 }))

    const { GET } = await import("./route")
    const response = await GET(new Request("http://localhost/api/mobile/v1/products/form-options") as unknown as NextRequest)

    expect(response.status).toBe(403)
    expect(brandFindManyMock).not.toHaveBeenCalled()
  })
})