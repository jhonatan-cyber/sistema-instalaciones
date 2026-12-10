import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  requirePermissionMock,
  requireResourceBranchAccessMock,
  getSaleWithPrismaMock,
  updateSaleWithPrismaMock,
  fullUpdateSaleWithPrismaMock,
  saleFindUniqueMock,
  loggerErrorMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  requireResourceBranchAccessMock: vi.fn(),
  getSaleWithPrismaMock: vi.fn(),
  updateSaleWithPrismaMock: vi.fn(),
  fullUpdateSaleWithPrismaMock: vi.fn(),
  saleFindUniqueMock: vi.fn(),
  loggerErrorMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/server/branch-access", () => ({
  BranchAccessError: class BranchAccessError extends Error {
    constructor(message: string, public readonly statusCode: number) {
      super(message)
    }
  },
  requireResourceBranchAccess: requireResourceBranchAccessMock,
}))
vi.mock("@/lib/prisma", () => ({ prisma: { sale: { findUnique: saleFindUniqueMock } } }))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/sales/interface/api/get-sale", () => ({ getSaleWithPrisma: getSaleWithPrismaMock }))
vi.mock("@/modules/sales/interface/api/update-sale", () => ({ updateSaleWithPrisma: updateSaleWithPrismaMock }))
vi.mock("@/modules/sales/interface/api/full-update-sale", () => ({ fullUpdateSaleWithPrisma: fullUpdateSaleWithPrismaMock }))

describe("/api/mobile/v1/sales/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    requireResourceBranchAccessMock.mockResolvedValue(undefined)
    getSaleWithPrismaMock.mockResolvedValue({
      id: "sale-1",
      branchId: "branch-1",
      total: 120,
      items: [{ product: { name: "Lente", unitCost: 45 } }],
    })
    updateSaleWithPrismaMock.mockResolvedValue({ id: "sale-1", status: "cancelada" })
    fullUpdateSaleWithPrismaMock.mockResolvedValue({ id: "sale-1", total: 120 })
    saleFindUniqueMock.mockResolvedValue({ branchId: "branch-1" })
  })

  it("returns sale details without exposing internal product costs", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/sales/sale-1") as NextRequest,
      { params: Promise.resolve({ id: "sale-1" }) },
    )

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({
      id: "sale-1",
      items: [{ product: { name: "Lente" } }],
    })
    expect(body.items[0].product).not.toHaveProperty("unitCost")
    expect(requireResourceBranchAccessMock).toHaveBeenCalledWith(
      { userId: "user-1", userRole: "owner" },
      "sale",
      "sale-1",
    )
  })

  it("does not update a sale into a different branch", async () => {
    const { PUT } = await import("./route")
    const response = await PUT(
      new Request("https://somme.test/api/mobile/v1/sales/sale-1", {
        method: "PUT",
        body: JSON.stringify({ branchId: "branch-2", items: [] }),
      }) as NextRequest,
      { params: Promise.resolve({ id: "sale-1" }) },
    )

    expect(response.status).toBe(400)
    expect(fullUpdateSaleWithPrismaMock).not.toHaveBeenCalled()
  })

  it("attributes cancellation to the authenticated user", async () => {
    const { PATCH } = await import("./route")
    const response = await PATCH(
      new Request("https://somme.test/api/mobile/v1/sales/sale-1", {
        method: "PATCH",
        body: JSON.stringify({ status: "cancelada", cancelReason: "Duplicada" }),
      }) as NextRequest,
      { params: Promise.resolve({ id: "sale-1" }) },
    )

    expect(response.status).toBe(200)
    expect(updateSaleWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({ sale: { findUnique: saleFindUniqueMock } }),
      expect.objectContaining({
        id: "sale-1",
        status: "cancelada",
        cancelReason: "Duplicada",
        cancelledByUserId: "user-1",
      }),
    )
  })
})