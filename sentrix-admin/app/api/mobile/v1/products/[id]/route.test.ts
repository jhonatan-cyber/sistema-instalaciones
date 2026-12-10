import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePermissionMock = vi.fn()
const updateProductWithPrismaMock = vi.fn()
const deleteProductWithPrismaMock = vi.fn()
const getProductWithPrismaMock = vi.fn()
const listPublicCompatibleProductsMock = vi.fn()
const notifyStorefrontSyncMock = vi.fn()
const resolveMobileBranchIdMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))

vi.mock("@/modules/products/interface/api/products", () => ({
  getProductWithPrisma: getProductWithPrismaMock,
  updateProductWithPrisma: updateProductWithPrismaMock,
  deleteProductWithPrisma: deleteProductWithPrismaMock,
}))

vi.mock("@/modules/storefront-products/infrastructure/services/StorefrontSyncService", () => ({
  notifyStorefrontSync: notifyStorefrontSyncMock,
}))

vi.mock("@/modules/product-compatibility/product-compatibility", () => ({
  listPublicCompatibleProducts: listPublicCompatibleProductsMock,
}))

vi.mock("../../_lib/branch-access", () => ({
  resolveMobileBranchId: resolveMobileBranchIdMock,
}))

function forbidden() {
  return Response.json({ error: "Forbidden" }, { status: 403 })
}

describe("mobile product actions API", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    getProductWithPrismaMock.mockResolvedValue({ id: "product-1", branchId: "branch-1" })
  })

  it("updates editable fields without accepting branch or creator overrides", async () => {
    requirePermissionMock.mockResolvedValueOnce(forbidden()).mockResolvedValueOnce({ userId: "user-1", userRole: "staff" })
    updateProductWithPrismaMock.mockResolvedValueOnce({ id: "product-1", name: "Lente", purchasePrice: 40 })

    const { PUT } = await import("./route")
    const response = await PUT(
      new Request("http://localhost/api/mobile/v1/products/product-1", {
        method: "PUT",
        body: JSON.stringify({
          name: "Lente",
          branchId: "branch-foreign",
          createdByUserId: "untrusted-user",
        }),
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.not.toHaveProperty("purchasePrice")
    expect(resolveMobileBranchIdMock).toHaveBeenCalledWith({ userId: "user-1", userRole: "staff" }, null)
    expect(updateProductWithPrismaMock).toHaveBeenCalledWith("product-1", { name: "Lente" }, "user-1")
    expect(notifyStorefrontSyncMock).toHaveBeenCalledWith("products", {
      action: "updated",
      productId: "product-1",
    })
  })

  it("returns the product when compatible products cannot be loaded", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1", userRole: "staff" })
    getProductWithPrismaMock.mockResolvedValueOnce({
      id: "product-1",
      branchId: "branch-1",
      catalogProductId: "catalog-1",
      purchasePrice: 40,
    })
    listPublicCompatibleProductsMock.mockRejectedValueOnce(new Error("Compatibility lookup failed"))

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/mobile/v1/products/product-1") as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      id: "product-1",
      compatibleProducts: [],
    })
    expect(getProductWithPrismaMock).toHaveBeenCalledWith("product-1", "branch-1")
    expect(resolveMobileBranchIdMock).toHaveBeenCalledWith(
      {
        userId: "user-1",
        userRole: "staff",
        canViewCost: false,
        restrictToAssignedBranch: false,
      },
      null,
    )
  })

  it("requires a boolean active value before changing product status", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1", userRole: "staff" })

    const { PATCH } = await import("./route")
    const response = await PATCH(
      new Request("http://localhost/api/mobile/v1/products/product-1", {
        method: "PATCH",
        body: JSON.stringify({ active: "false" }),
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(400)
    expect(updateProductWithPrismaMock).not.toHaveBeenCalled()
  })

  it("changes active status through the shared product update service", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1", userRole: "staff" })
    updateProductWithPrismaMock.mockResolvedValueOnce({ id: "product-1", active: false, purchasePrice: 40 })

    const { PATCH } = await import("./route")
    const response = await PATCH(
      new Request("http://localhost/api/mobile/v1/products/product-1", {
        method: "PATCH",
        body: JSON.stringify({ active: false }),
      }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.not.toHaveProperty("purchasePrice")
    expect(updateProductWithPrismaMock).toHaveBeenCalledWith("product-1", { active: false }, "user-1")
  })

  it("deletes a product only after an authorized branch-scoped lookup", async () => {
    requirePermissionMock.mockResolvedValueOnce(forbidden()).mockResolvedValueOnce({ userId: "user-1", userRole: "admin" })
    deleteProductWithPrismaMock.mockResolvedValueOnce({ message: "Deleted", deletedProducts: 1, deletedCatalog: true })

    const { DELETE } = await import("./route")
    const response = await DELETE(
      new Request("http://localhost/api/mobile/v1/products/product-1", { method: "DELETE" }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      message: "Producto eliminado del catálogo y de todas las sucursales.",
      deletedCatalog: true,
    })
    expect(getProductWithPrismaMock).toHaveBeenCalledWith("product-1", "branch-1")
    expect(deleteProductWithPrismaMock).toHaveBeenCalledWith("product-1")
    expect(notifyStorefrontSyncMock).toHaveBeenCalledWith("products", {
      action: "deleted",
      productId: "product-1",
    })
  })

  it("does not allow staff to delete the product catalog even when they have delete permission", async () => {
    requirePermissionMock.mockResolvedValueOnce(forbidden()).mockResolvedValueOnce({ userId: "user-1", userRole: "staff" })

    const { DELETE } = await import("./route")
    const response = await DELETE(
      new Request("http://localhost/api/mobile/v1/products/product-1", { method: "DELETE" }) as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(403)
    expect(getProductWithPrismaMock).not.toHaveBeenCalled()
    expect(deleteProductWithPrismaMock).not.toHaveBeenCalled()
  })
})