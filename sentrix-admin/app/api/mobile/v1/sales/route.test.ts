import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  requirePermissionMock,
  resolveMobileBranchIdMock,
  createSaleWithPrismaMock,
  listSalesWithPrismaMock,
  productFindFirstMock,
  loggerErrorMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  resolveMobileBranchIdMock: vi.fn(),
  createSaleWithPrismaMock: vi.fn(),
  listSalesWithPrismaMock: vi.fn(),
  productFindFirstMock: vi.fn(),
  loggerErrorMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({
  prisma: { client: "test", product: { findFirst: productFindFirstMock } },
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/sales/interface/api/create-sale", () => ({
  createSaleWithPrisma: createSaleWithPrismaMock,
}))
vi.mock("@/modules/sales/interface/api/list-sales", () => ({
  listSalesWithPrisma: listSalesWithPrismaMock,
}))
vi.mock("../_lib/branch-access", () => ({ resolveMobileBranchId: resolveMobileBranchIdMock }))

describe("/api/mobile/v1/sales", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    listSalesWithPrismaMock.mockResolvedValue({ data: [], pagination: { total: 0 } })
    productFindFirstMock.mockResolvedValue({ id: "product-1", salePrice: 80 })
    createSaleWithPrismaMock.mockResolvedValue({ id: "sale-1", total: 80 })
  })

  it("lists sales within the caller's resolved branch", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/sales?branchId=branch-1&paymentMethod=efectivo") as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(listSalesWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({ client: "test" }),
      expect.objectContaining({ branchId: "branch-1", paymentMethod: "efectivo", page: 1, limit: 30 }),
    )
  })

  it("creates a sale with the session seller and resolved branch, ignoring spoofed ids", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/sales", {
        method: "POST",
        body: JSON.stringify({
          clientName: "Cliente",
          sellerUserId: "attacker-user",
          branchId: "branch-1",
          items: [{ productId: "product-1", quantity: 1, price: 80 }],
          date: "2026-12-02",
          total: 80,
        }),
      }) as NextRequest,
    )

    expect(response.status).toBe(201)
    expect(productFindFirstMock).toHaveBeenCalledWith({
      where: { id: "product-1", branchId: "branch-1", active: true },
      select: { id: true, salePrice: true },
    })
    expect(createSaleWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({ client: "test" }),
      expect.objectContaining({
        sellerUserId: "user-1",
        branchId: "branch-1",
        clientName: "Cliente",
        subtotal: 80,
        total: 80,
        discount: 0,
        items: [{ productId: "product-1", quantity: 1, price: 80, priceType: "customer" }],
      }),
    )
  })

  it("returns forbidden when the requested branch is not authorized", async () => {
    const { BranchAccessError } = await import("@/lib/server/branch-access")
    resolveMobileBranchIdMock.mockRejectedValueOnce(
      new BranchAccessError("No tienes acceso a esta sucursal", 403),
    )
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/sales", {
        method: "POST",
        body: JSON.stringify({ branchId: "branch-2" }),
      }) as NextRequest,
    )

    expect(response.status).toBe(403)
    expect(createSaleWithPrismaMock).not.toHaveBeenCalled()
  })

  it("rejects stale client prices before creating a sale", async () => {
    productFindFirstMock.mockResolvedValueOnce({ id: "product-1", salePrice: 90 })
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/sales", {
        method: "POST",
        body: JSON.stringify({
          clientName: "Cliente",
          branchId: "branch-1",
          items: [{ productId: "product-1", quantity: 1, price: 80 }],
          date: "2026-12-02",
          total: 80,
        }),
      }) as NextRequest,
    )

    expect(response.status).toBe(409)
    expect(createSaleWithPrismaMock).not.toHaveBeenCalled()
  })
})