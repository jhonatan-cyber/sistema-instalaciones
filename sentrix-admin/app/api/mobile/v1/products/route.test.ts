import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requireProductReadPermissionMock = vi.fn()
const requirePermissionMock = vi.fn()
const checkPermissionMock = vi.fn()
const listProductsWithPrismaMock = vi.fn()
const createProductWithPrismaMock = vi.fn()
const notifyStorefrontSyncMock = vi.fn()
const resolveMobileBranchIdMock = vi.fn()

vi.mock("@/lib/server/product-access", () => ({
  requireProductReadPermission: requireProductReadPermissionMock,
}))

vi.mock("@/lib/api-permissions", () => ({
  checkPermission: checkPermissionMock,
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))

vi.mock("@/modules/products/interface/api/products", () => ({
  listProductsWithPrisma: listProductsWithPrismaMock,
  createProductWithPrisma: createProductWithPrismaMock,
}))

vi.mock("@/modules/storefront-products/infrastructure/services/StorefrontSyncService", () => ({
  notifyStorefrontSync: notifyStorefrontSyncMock,
}))

vi.mock("../_lib/branch-access", () => ({
  resolveMobileBranchId: resolveMobileBranchIdMock,
}))

function forbidden() {
  return Response.json({ error: "Forbidden" }, { status: 403 })
}

describe("mobile products API", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    checkPermissionMock.mockResolvedValue(false)
    resolveMobileBranchIdMock.mockResolvedValue(undefined)
  })

  it("returns creation permission and omits costs from product list data", async () => {
    requireProductReadPermissionMock.mockResolvedValueOnce({ userId: "user-1", canViewCost: false })
    listProductsWithPrismaMock.mockResolvedValueOnce({
      data: [{ id: "product-1", name: "Cámara", purchasePrice: 40 }],
      pagination: { total: 1, totalPages: 1 },
    })
    checkPermissionMock.mockResolvedValueOnce(true)

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/mobile/v1/products?categoryId=category-1") as unknown as NextRequest,
    )
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.permissions).toEqual({ create: true, edit: false, delete: false, kardex: false })
    expect(body.data[0]).not.toHaveProperty("purchasePrice")
    expect(checkPermissionMock).toHaveBeenCalledWith("user-1", "inventory", "create")
    expect(checkPermissionMock).toHaveBeenCalledWith("user-1", "products", "edit")
    expect(checkPermissionMock).toHaveBeenCalledWith("user-1", "inventory", "delete")
    expect(checkPermissionMock).toHaveBeenCalledWith("user-1", "inventory", "view")
  })

  it("creates products with the existing domain service and filters restricted cost data", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1", userRole: "staff" })
    createProductWithPrismaMock.mockResolvedValueOnce({
      id: "product-1",
      name: "Cámara",
      purchasePrice: 40,
    })

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/mobile/v1/products", {
        method: "POST",
        body: JSON.stringify({
          code: "CAM-001",
          name: "Cámara",
          categoryId: "category-1",
          parentId: "subcategory-1",
          purchasePrice: 40,
          salePrice: 120,
          minimumStock: 3,
          brandId: "brand-1",
          model: "X1",
          supplierId: "supplier-1",
          description: "Descripción",
          photos: ["/img/products/front.webp", "/img/products/back.webp"],
          createdByUserId: "untrusted-user",
        }),
      }) as unknown as NextRequest,
    )
    const body = await response.json()

    expect(response.status).toBe(201)
    expect(createProductWithPrismaMock).toHaveBeenCalledWith({
      code: "CAM-001",
      name: "Cámara",
      categoryId: "category-1",
      parentId: "subcategory-1",
      purchasePrice: 40,
      salePrice: 120,
      minimumStock: 3,
      brandId: "brand-1",
      model: "X1",
      supplierId: "supplier-1",
      description: "Descripción",
      photos: ["/img/products/front.webp", "/img/products/back.webp"],
      createdByUserId: "user-1",
    })
    expect(body).not.toHaveProperty("purchasePrice")
    expect(notifyStorefrontSyncMock).toHaveBeenCalledWith("products", {
      action: "created",
      productId: "product-1",
    })
  })

  it("denies creation unless inventory or products create permission is granted", async () => {
    requirePermissionMock.mockResolvedValueOnce(forbidden()).mockResolvedValueOnce(forbidden())

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/mobile/v1/products", {
        method: "POST",
        body: JSON.stringify({ name: "Cámara" }),
      }) as unknown as NextRequest,
    )

    expect(response.status).toBe(403)
    expect(requirePermissionMock).toHaveBeenNthCalledWith(1, expect.any(Request), "inventory", "create")
    expect(requirePermissionMock).toHaveBeenNthCalledWith(2, expect.any(Request), "products", "create")
    expect(createProductWithPrismaMock).not.toHaveBeenCalled()
  })
})