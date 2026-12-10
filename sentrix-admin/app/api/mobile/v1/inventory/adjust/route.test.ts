import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  requirePermissionMock,
  resolveMobileBranchIdMock,
  transactionMock,
  applyInventoryStockAdjustmentMock,
  loggerErrorMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  resolveMobileBranchIdMock: vi.fn(),
  transactionMock: vi.fn(),
  applyInventoryStockAdjustmentMock: vi.fn(),
  loggerErrorMock: vi.fn(),
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: transactionMock } }))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("@/modules/inventory/infrastructure/prisma/stock-adjustments", () => ({
  applyInventoryStockAdjustment: applyInventoryStockAdjustmentMock,
}))
vi.mock("../../_lib/branch-access", () => ({
  resolveMobileBranchId: resolveMobileBranchIdMock,
}))

describe("POST /api/mobile/v1/inventory/adjust", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    transactionMock.mockImplementation(async (callback) => callback({ id: "transaction" }))
    applyInventoryStockAdjustmentMock.mockResolvedValue({ id: "product-1", stock: 9 })
  })

  it("uses the validated stock adjustment case in the resolved branch", async () => {
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/inventory/adjust", {
        method: "POST",
        body: JSON.stringify({ productId: "product-1", delta: 2 }),
      }) as NextRequest,
    )

    expect(requirePermissionMock).toHaveBeenCalledWith(
      expect.any(Request),
      "inventory",
      "edit",
    )
    expect(resolveMobileBranchIdMock).toHaveBeenCalledWith(
      { userId: "user-1", userRole: "owner" },
      undefined,
    )
    expect(applyInventoryStockAdjustmentMock).toHaveBeenCalledWith(
      { id: "transaction" },
      { productId: "product-1", delta: 2, branchId: "branch-1", requireActive: true },
    )
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      success: true,
      productId: "product-1",
      branchId: "branch-1",
      stock: 9,
    })
  })

  it("returns forbidden when a requested branch is outside the user's scope", async () => {
    const { BranchAccessError } = await import("@/lib/server/branch-access")
    resolveMobileBranchIdMock.mockRejectedValueOnce(
      new BranchAccessError("No tienes acceso a esta sucursal", 403),
    )
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/inventory/adjust", {
        method: "POST",
        body: JSON.stringify({ productId: "product-1", delta: 2, branchId: "branch-2" }),
      }) as NextRequest,
    )

    expect(response.status).toBe(403)
    expect(transactionMock).not.toHaveBeenCalled()
  })
})