import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  requirePermissionMock,
  resolveMobileBranchIdMock,
  cashRecordFindUniqueMock,
  listCashRecordSalesWithPrismaMock,
  loggerErrorMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  resolveMobileBranchIdMock: vi.fn(),
  cashRecordFindUniqueMock: vi.fn(),
  listCashRecordSalesWithPrismaMock: vi.fn(),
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
}))
vi.mock("@/lib/prisma", () => ({ prisma: { cashRecord: { findUnique: cashRecordFindUniqueMock } } }))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("../../../_lib/branch-access", () => ({ resolveMobileBranchId: resolveMobileBranchIdMock }))
vi.mock("@/modules/cash/interface/api/list-cash-record-sales", () => ({
  listCashRecordSalesWithPrisma: listCashRecordSalesWithPrismaMock,
}))

describe("/api/mobile/v1/cash-records/[id]/sales", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    cashRecordFindUniqueMock.mockResolvedValue({ branchId: "branch-1" })
    listCashRecordSalesWithPrismaMock.mockResolvedValue([
      { id: "sale-1", total: 80, product: { unitCost: 30, name: "Lente" } },
    ])
  })

  it("returns cash-associated sales without exposing product costs", async () => {
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/cash-records/cash-1/sales") as NextRequest,
      { params: Promise.resolve({ id: "cash-1" }) },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual([
      { id: "sale-1", total: 80, product: { name: "Lente" } },
    ])
    expect(resolveMobileBranchIdMock).toHaveBeenCalledWith(
      { userId: "user-1", userRole: "owner" },
      "branch-1",
    )
    expect(listCashRecordSalesWithPrismaMock).toHaveBeenCalledWith(expect.anything(), "cash-1")
  })

  it("does not read sales when the caller's branch does not match the cash record", async () => {
    const { BranchAccessError } = await import("@/lib/server/branch-access")
    resolveMobileBranchIdMock.mockRejectedValueOnce(new BranchAccessError("No tienes acceso a esta sucursal", 403))
    const { GET } = await import("./route")
    const response = await GET(
      new Request("https://somme.test/api/mobile/v1/cash-records/cash-1/sales") as NextRequest,
      { params: Promise.resolve({ id: "cash-1" }) },
    )

    expect(response.status).toBe(403)
    expect(listCashRecordSalesWithPrismaMock).not.toHaveBeenCalled()
  })
})