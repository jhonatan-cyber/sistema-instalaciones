import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePermissionMock = vi.fn()
const getProductWithPrismaMock = vi.fn()
const getProductRegistrationHistoryWithPrismaMock = vi.fn()
const getKardexMovementsMock = vi.fn()
const getKardexMovementStatsMock = vi.fn()
const resolveMobileBranchIdMock = vi.fn()

vi.mock("@/lib/prisma", () => ({ prisma: {} }))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))

vi.mock("@/modules/products/interface/api/products", () => ({
  getProductWithPrisma: getProductWithPrismaMock,
  getProductRegistrationHistoryWithPrisma: getProductRegistrationHistoryWithPrismaMock,
}))

vi.mock("@/modules/inventory/interface/api/kardex", () => ({
  createKardexApi: () => ({
    getKardexMovements: getKardexMovementsMock,
    getKardexMovementStats: getKardexMovementStatsMock,
  }),
}))

vi.mock("../../../_lib/branch-access", () => ({
  resolveMobileBranchId: resolveMobileBranchIdMock,
}))

describe("GET /api/mobile/v1/products/[id]/kardex", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "staff" })
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    getProductWithPrismaMock.mockResolvedValue({
      id: "product-1",
      name: "Cámara",
      code: "CAM-1",
      catalogProductId: "catalog-1",
      branchProducts: [{ id: "product-1" }, { id: "product-2" }],
    })
    getProductRegistrationHistoryWithPrismaMock.mockResolvedValue(null)
    getKardexMovementsMock.mockResolvedValue({ movements: [], total: 5 })
    getKardexMovementStatsMock.mockResolvedValue({ entries: 35, exits: 9, transfers: 12 })
  })

  it("filters movements by product and authorized branch with bounded pagination", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/mobile/v1/products/product-1/kardex?page=0&limit=500&branchId=branch-2") as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      product: { id: "product-1", name: "Cámara", code: "CAM-1" },
      movements: [],
      total: 5,
      stats: { entries: 35, exits: 9, transfers: 12 },
    })
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "inventory", "view")
    expect(resolveMobileBranchIdMock).toHaveBeenCalledWith({ userId: "user-1", userRole: "staff" }, "branch-2")
    expect(getProductWithPrismaMock).toHaveBeenCalledWith("product-1")
    expect(getKardexMovementsMock).toHaveBeenNthCalledWith(1, {
      productId: "product-1",
      productIds: ["product-1", "product-2"],
      productCatalogId: "catalog-1",
      branchId: "branch-1",
      page: 1,
      limit: 100,
    }, [])
    expect(getKardexMovementStatsMock).toHaveBeenCalledWith({
      productId: "product-1",
      productIds: ["product-1", "product-2"],
      productCatalogId: "catalog-1",
      branchId: "branch-1",
    })
  })

  it("loads all locations and calculates movement stats when all is selected", async () => {
    requirePermissionMock.mockResolvedValueOnce({ userId: "user-1", userRole: "admin" })
    resolveMobileBranchIdMock.mockResolvedValueOnce(undefined)
    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/mobile/v1/products/product-1/kardex?branchId=all") as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      total: 5,
      stats: { entries: 35, exits: 9, transfers: 12 },
    })
    expect(resolveMobileBranchIdMock).toHaveBeenCalledWith({ userId: "user-1", userRole: "admin" }, undefined)
    expect(getProductWithPrismaMock).toHaveBeenCalledWith("product-1")
    expect(getKardexMovementsMock).toHaveBeenNthCalledWith(1, {
      productId: "product-1",
      productIds: ["product-1", "product-2"],
      productCatalogId: "catalog-1",
      branchId: undefined,
      page: 1,
      limit: 50,
    }, [])
    expect(getKardexMovementStatsMock).toHaveBeenCalledWith({
      productId: "product-1",
      productIds: ["product-1", "product-2"],
      productCatalogId: "catalog-1",
      branchId: undefined,
    })
  })

  it("includes the product registration activity in the movement list without counting it as a stock transfer", async () => {
    getProductRegistrationHistoryWithPrismaMock.mockResolvedValueOnce({
      id: "log-log-1",
      occurredAt: "2026-07-16T16:12:09.000Z",
      sourceType: "activity_log",
      direction: "neutral",
      quantity: 0,
      title: "Producto registrado en el sistema",
      detail: "Producto registrado: Cable De Corriente",
      branchName: null,
      actorName: "Ana Pérez",
      referenceId: "log-1",
    })
    getKardexMovementsMock.mockReset()
    getKardexMovementsMock
      .mockImplementationOnce((_filters, additionalMovements = []) => Promise.resolve({
        movements: additionalMovements,
        total: 5 + additionalMovements.length,
      }))
    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/mobile/v1/products/product-1/kardex?branchId=all") as unknown as NextRequest,
      { params: Promise.resolve({ id: "product-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      total: 6,
      movements: [
        {
          id: "log-log-1",
          date: "2026-07-16T16:12:09.000Z",
          type: "transferencia",
          source: "transferencia",
          quantity: 0,
          title: "Producto registrado en el sistema",
          notes: "Producto registrado: Cable De Corriente",
          userName: "Ana Pérez",
        },
      ],
      stats: { entries: 35, exits: 9, transfers: 12 },
    })
    expect(getProductRegistrationHistoryWithPrismaMock).toHaveBeenCalledWith("product-1", "catalog-1")
  })
})