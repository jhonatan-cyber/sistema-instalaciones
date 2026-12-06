import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePermissionMock = vi.fn()
const listProductsWithPrismaMock = vi.fn()
const createProductWithPrismaMock = vi.fn()
const findUserMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: findUserMock } },
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))

vi.mock("@/modules/products/interface/api/products", () => ({
  listProductsWithPrisma: listProductsWithPrismaMock,
  createProductWithPrisma: createProductWithPrismaMock,
}))

vi.mock("@/modules/storefront-products/infrastructure/services/StorefrontSyncService", () => ({
  notifyStorefrontSync: vi.fn(),
}))

function forbidden() {
  return Response.json({ error: "Forbidden" }, { status: 403 })
}

describe("/api/products permissions", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("allows sales users to read the product catalog", async () => {
    requirePermissionMock
      .mockResolvedValueOnce(forbidden())
      .mockResolvedValueOnce(forbidden())
      .mockResolvedValueOnce({ userId: "sales-user" })
    listProductsWithPrismaMock.mockResolvedValueOnce({
      data: [],
      pagination: { total: 0, totalPages: 0 },
    })
    findUserMock.mockResolvedValueOnce({ branchId: "assigned-branch" })

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/products?grouped=true&branchId=other-branch") as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(requirePermissionMock).toHaveBeenNthCalledWith(
      3,
      expect.any(Request),
      "sales",
      "view",
    )
    expect(listProductsWithPrismaMock).toHaveBeenCalledOnce()
    expect(listProductsWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({ branchId: "assigned-branch" }),
    )
  })

  it("does not grant product creation through sales permissions", async () => {
    requirePermissionMock
      .mockResolvedValueOnce(forbidden())
      .mockResolvedValueOnce(forbidden())

    const { POST } = await import("./route")
    const response = await POST(
      new Request("http://localhost/api/products", {
        method: "POST",
        body: JSON.stringify({ name: "Producto" }),
      }) as unknown as NextRequest,
    )

    expect(response.status).toBe(403)
    expect(requirePermissionMock).toHaveBeenCalledTimes(2)
    expect(requirePermissionMock).not.toHaveBeenCalledWith(
      expect.any(Request),
      "sales",
      expect.any(String),
    )
    expect(createProductWithPrismaMock).not.toHaveBeenCalled()
  })
})
