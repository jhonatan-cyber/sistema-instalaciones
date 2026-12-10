import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  authMock,
  requirePermissionMock,
  resolveMobileBranchIdMock,
  cashRecordFindUniqueMock,
  productFindFirstMock,
  createCashWithdrawalMock,
  createSaleWithPrismaMock,
  createBranchMock,
  updateBranchMock,
  toggleBranchActiveMock,
  deleteBranchMock,
  createBrandMock,
  updateBrandMock,
  toggleBrandActiveMock,
  deleteBrandMock,
  receiptFindUniqueMock,
  receiptCreateMock,
  receiptUpdateMock,
  receiptUpdateManyMock,
  loggerErrorMock,
  receipts,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  requirePermissionMock: vi.fn(),
  resolveMobileBranchIdMock: vi.fn(),
  cashRecordFindUniqueMock: vi.fn(),
  productFindFirstMock: vi.fn(),
  createCashWithdrawalMock: vi.fn(),
  createSaleWithPrismaMock: vi.fn(),
  createBranchMock: vi.fn(),
  updateBranchMock: vi.fn(),
  toggleBranchActiveMock: vi.fn(),
  deleteBranchMock: vi.fn(),
  createBrandMock: vi.fn(),
  updateBrandMock: vi.fn(),
  toggleBrandActiveMock: vi.fn(),
  deleteBrandMock: vi.fn(),
  receiptFindUniqueMock: vi.fn(),
  receiptCreateMock: vi.fn(),
  receiptUpdateMock: vi.fn(),
  receiptUpdateManyMock: vi.fn(),
  loggerErrorMock: vi.fn(),
  receipts: new Map<string, Record<string, unknown>>(),
}))

function getReceiptKey(userId: string, operationId: string) {
  return `${userId}:${operationId}`
}

vi.mock("@/lib/auth", () => ({ auth: authMock }))
vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}))
vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: { findFirst: productFindFirstMock },
    mobileSyncReceipt: {
      findUnique: receiptFindUniqueMock,
      create: receiptCreateMock,
      update: receiptUpdateMock,
      updateMany: receiptUpdateManyMock,
    },
    cashRecord: { findUnique: cashRecordFindUniqueMock },
    $transaction: vi.fn(),
  },
}))
vi.mock("@/lib/server/branch-access", () => ({
  BranchAccessError: class BranchAccessError extends Error {
    constructor(message: string, readonly statusCode: number) {
      super(message)
    }
  },
}))
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }))
vi.mock("../_lib/branch-access", () => ({ resolveMobileBranchId: resolveMobileBranchIdMock }))
vi.mock("@/modules/attendances/interface/api/attendances", () => ({
  checkInAttendanceWithPrisma: vi.fn(),
  checkOutAttendanceWithPrisma: vi.fn(),
}))
vi.mock("@/modules/cash/interface/api/close-cash-record", () => ({ closeCashRecordWithPrisma: vi.fn() }))
vi.mock("@/modules/cash/interface/api/create-cash-record", () => ({ createCashRecordWithPrisma: vi.fn() }))
vi.mock("@/modules/cash/interface/api/create-cash-withdrawal", () => ({ createCashWithdrawalWithPrisma: createCashWithdrawalMock }))
vi.mock("@/modules/cash/interface/api/get-open-cash-record", () => ({ getOpenCashRecordWithPrisma: vi.fn() }))
vi.mock("@/modules/expenses/interface/api/create-expense", () => ({ createExpenseWithPrisma: vi.fn() }))
vi.mock("@/modules/inventory/infrastructure/prisma/stock-adjustments", () => ({
  applyInventoryStockAdjustment: vi.fn(),
}))
vi.mock("@/modules/sales/interface/api/create-sale", () => ({
  createSaleWithPrisma: createSaleWithPrismaMock,
}))
vi.mock("@/modules/storefront-products/infrastructure/services/StorefrontSyncService", () => ({
  notifyStorefrontSync: vi.fn(),
}))
vi.mock("@/modules/branches/interface/api/branches", () => ({
  createBranch: createBranchMock,
  deleteBranch: deleteBranchMock,
  toggleBranchActive: toggleBranchActiveMock,
  updateBranch: updateBranchMock,
}))
vi.mock("@/modules/brands/interface/api/brands", () => ({
  createBrandWithPrisma: createBrandMock,
  deleteBrandWithPrisma: deleteBrandMock,
  toggleBrandWithPrisma: toggleBrandActiveMock,
  updateBrandWithPrisma: updateBrandMock,
}))

describe("POST /api/mobile/v1/sync", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    receipts.clear()
    authMock.mockResolvedValue({ user: { id: "user-1" } })
    requirePermissionMock.mockResolvedValue({ userId: "user-1", userRole: "owner" })
    resolveMobileBranchIdMock.mockResolvedValue("branch-1")
    cashRecordFindUniqueMock.mockResolvedValue(undefined)
    productFindFirstMock.mockResolvedValue({ id: "product-1", salePrice: 80 })
    createCashWithdrawalMock.mockResolvedValue({ idempotencyKey: "cash-withdrawal:withdrawal-key", amount: 25 })
    createSaleWithPrismaMock.mockResolvedValue({ id: "sale-1", total: 80 })
    createBrandMock.mockImplementation(async (input: Record<string, unknown>) => ({
      id: input.id,
      name: input.name,
      logo: input.logo ?? null,
      active: true,
      createdAt: new Date().toISOString(),
      _count: { products: 0 },
    }))
    updateBrandMock.mockImplementation(async (id: string, input: Record<string, unknown>) => ({
      id,
      name: input.name,
      logo: input.logo ?? null,
      active: true,
      createdAt: new Date().toISOString(),
      _count: { products: 0 },
    }))
    toggleBrandActiveMock.mockImplementation(async (id: string, active: boolean) => ({
      id,
      name: "Marca móvil",
      logo: null,
      active,
      createdAt: new Date().toISOString(),
      _count: { products: 0 },
    }))
    deleteBrandMock.mockResolvedValue(undefined)
    receiptFindUniqueMock.mockImplementation(async ({ where }) =>
      receipts.get(getReceiptKey(where.userId_operationId.userId, where.userId_operationId.operationId)) || null,
    )
    receiptCreateMock.mockImplementation(async ({ data }) => {
      const receipt = { id: `receipt-${data.operationId}`, ...data, result: null }
      receipts.set(getReceiptKey(data.userId, data.operationId), receipt)
      return receipt
    })
    receiptUpdateMock.mockImplementation(async ({ where, data }) => {
      const key = getReceiptKey(where.userId_operationId.userId, where.userId_operationId.operationId)
      const receipt = receipts.get(key)
      Object.assign(receipt || {}, data)
      return receipt
    })
    receiptUpdateManyMock.mockImplementation(async ({ where, data }) => {
      const key = getReceiptKey(where.userId, where.operationId)
      const receipt = receipts.get(key)
      if (!receipt || receipt.status !== where.status || receipt.payloadHash !== where.payloadHash) {
        return { count: 0 }
      }
      Object.assign(receipt, data)
      return { count: 1 }
    })
  })

  it("applies a sale once and replays its saved result for the same operation id", async () => {
    const operation = {
      operationId: "sale-operation-1",
      type: "sale.create",
      occurredAt: "2026-12-02T18:00:00.000Z",
      branchId: "branch-1",
      payload: {
        clientName: "Cliente",
        paymentMethod: "efectivo",
        items: [{ productId: "product-1", quantity: 1, price: 80 }],
      },
    }
    const { POST } = await import("./route")

    const first = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [operation] }),
      }) as NextRequest,
    )
    const second = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [operation] }),
      }) as NextRequest,
    )

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    const firstResult = (await first.json()).results[0]
    const secondResult = (await second.json()).results[0]
    expect(firstResult.status).toBe("synced")
    expect(secondResult).toEqual(firstResult)
    expect(createSaleWithPrismaMock).toHaveBeenCalledTimes(1)
    expect(receipts.get("user-1:sale-operation-1")?.status).toBe("synced")
  })

  it("syncs an offline cash withdrawal to its cash record once", async () => {
    cashRecordFindUniqueMock.mockResolvedValue({ id: "cash-1", branchId: "branch-1" })
    const operation = {
      operationId: "cash-withdrawal-operation-1",
      type: "cash.withdrawal",
      occurredAt: "2026-12-02T18:00:00.000Z",
      branchId: "branch-1",
      payload: {
        cashRecordId: "cash-1",
        amount: 25,
        reason: "Depósito bancario",
        idempotencyKey: "withdrawal-key",
      },
    }
    const { POST } = await import("./route")

    const first = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [operation] }),
      }) as NextRequest,
    )
    const second = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [operation] }),
      }) as NextRequest,
    )

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    const firstResult = (await first.json()).results[0]
    const secondResult = (await second.json()).results[0]
    expect(firstResult.status).toBe("synced")
    expect(secondResult).toEqual(firstResult)
    expect(createCashWithdrawalMock).toHaveBeenCalledTimes(1)
    expect(createCashWithdrawalMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        cashRecordId: "cash-1",
        userId: "user-1",
        branchId: "branch-1",
        amount: 25,
        reason: "Depósito bancario",
        idempotencyKey: "withdrawal-key",
      }),
    )
  })

  it("creates a branch through the backend use case and replays the idempotent result", async () => {
    const id = "550e8400-e29b-41d4-a716-446655440000"
    createBranchMock.mockResolvedValue({
      id,
      name: "Sucursal móvil",
      address: null,
      phone: null,
      email: null,
      type: "branch",
      active: true,
    })
    const operation = {
      operationId: "branch-operation-1",
      type: "branch.create",
      occurredAt: "2026-12-02T18:00:00.000Z",
      branchId: null,
      payload: { id, name: "Sucursal móvil", type: "branch" },
    }
    const { POST } = await import("./route")
    const first = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [operation] }),
      }) as NextRequest,
    )
    const second = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [operation] }),
      }) as NextRequest,
    )

    const firstResult = (await first.json()).results[0]
    const secondResult = (await second.json()).results[0]
    expect(firstResult.status).toBe("synced")
    expect(secondResult).toEqual(firstResult)
    expect(createBranchMock).toHaveBeenCalledTimes(1)
    expect(createBranchMock).toHaveBeenCalledWith({ id, name: "Sucursal móvil", type: "branch" })
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "branches", "create")
  })

  it("syncs branch edits, activation changes, and deletion with their matching permissions", async () => {
    const branch = { id: "branch-1", name: "Central", type: "branch", active: false }
    updateBranchMock.mockResolvedValue(branch)
    toggleBranchActiveMock.mockResolvedValue(branch)
    deleteBranchMock.mockResolvedValue(undefined)
    const operations = [
      {
        operationId: "branch-update-operation",
        type: "branch.update",
        occurredAt: "2026-12-02T18:00:00.000Z",
        branchId: "branch-1",
        payload: { name: "Central", type: "branch" },
      },
      {
        operationId: "branch-active-operation",
        type: "branch.set-active",
        occurredAt: "2026-12-02T18:01:00.000Z",
        branchId: "branch-1",
        payload: { active: false },
      },
      {
        operationId: "branch-delete-operation",
        type: "branch.delete",
        occurredAt: "2026-12-02T18:02:00.000Z",
        branchId: "branch-1",
        payload: {},
      },
    ]
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations }),
      }) as NextRequest,
    )
    const results = (await response.json()).results

    expect(results.map((result: { status: string }) => result.status)).toEqual([
      "synced",
      "synced",
      "synced",
    ])
    expect(updateBranchMock).toHaveBeenCalledWith("branch-1", { name: "Central", type: "branch" })
    expect(toggleBranchActiveMock).toHaveBeenCalledWith("branch-1", false)
    expect(deleteBranchMock).toHaveBeenCalledWith("branch-1")
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "branches", "edit")
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "branches", "delete")
  })

  it("creates a brand with its offline id and replays the idempotent result", async () => {
    const operation = {
      operationId: "brand-create-operation",
      type: "brand.create",
      occurredAt: "2026-12-02T18:00:00.000Z",
      branchId: null,
      payload: { id: "brand-offline-id", name: "Marca móvil", logo: "https://example.test/logo.png" },
    }
    const { POST } = await import("./route")
    const send = () => POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [operation] }),
      }) as NextRequest,
    )

    const first = await send()
    const second = await send()
    const firstResult = (await first.json()).results[0]
    const secondResult = (await second.json()).results[0]

    expect(firstResult.status).toBe("synced")
    expect(secondResult).toEqual(firstResult)
    expect(createBrandMock).toHaveBeenCalledTimes(1)
    expect(createBrandMock).toHaveBeenCalledWith({ id: "brand-offline-id", name: "Marca móvil", logo: "https://example.test/logo.png" })
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "brands", "create")
    expect(resolveMobileBranchIdMock).not.toHaveBeenCalled()
  })

  it("syncs brand edits, activation changes, and deletion with their matching permissions", async () => {
    const operations = [
      {
        operationId: "brand-update-operation",
        type: "brand.update",
        occurredAt: "2026-12-02T18:00:00.000Z",
        branchId: null,
        payload: { brandId: "brand-1", name: "Actualizada", logo: null },
      },
      {
        operationId: "brand-active-operation",
        type: "brand.set-active",
        occurredAt: "2026-12-02T18:01:00.000Z",
        branchId: null,
        payload: { brandId: "brand-1", active: false },
      },
      {
        operationId: "brand-activate-operation",
        type: "brand.set-active",
        occurredAt: "2026-12-02T18:01:30.000Z",
        branchId: null,
        payload: { brandId: "brand-1", active: true },
      },
      {
        operationId: "brand-delete-operation",
        type: "brand.delete",
        occurredAt: "2026-12-02T18:02:00.000Z",
        branchId: null,
        payload: { brandId: "brand-1" },
      },
    ]
    const { POST } = await import("./route")
    const response = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations }),
      }) as NextRequest,
    )
    const results = (await response.json()).results

    expect(results.map((result: { status: string }) => result.status)).toEqual([
      "synced",
      "synced",
      "synced",
      "synced",
    ])
    expect(updateBrandMock).toHaveBeenCalledWith("brand-1", { name: "Actualizada", logo: null })
    expect(toggleBrandActiveMock).toHaveBeenCalledWith("brand-1", false)
    expect(toggleBrandActiveMock).toHaveBeenCalledWith("brand-1", true)
    expect(deleteBrandMock).toHaveBeenCalledWith("brand-1")
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "brands", "edit")
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "brands", "deactivate")
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "brands", "activate")
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.any(Request), "brands", "delete")
  })

  it("rejects an operation id reused with a different payload and keeps expired-session work retryable", async () => {
    const operation = {
      operationId: "sale-operation-2",
      type: "sale.create",
      occurredAt: "2026-12-02T18:00:00.000Z",
      branchId: "branch-1",
      payload: {
        clientName: "Cliente",
        paymentMethod: "efectivo",
        items: [{ productId: "product-1", quantity: 1, price: 80 }],
      },
    }
    const { POST } = await import("./route")
    await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [operation] }),
      }) as NextRequest,
    )
    const altered = { ...operation, payload: { ...operation.payload, clientName: "Otro cliente" } }
    const duplicateResponse = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [altered] }),
      }) as NextRequest,
    )
    const duplicateResult = (await duplicateResponse.json()).results[0]
    expect(duplicateResult.status).toBe("rejected")
    expect(createSaleWithPrismaMock).toHaveBeenCalledTimes(1)

    authMock.mockResolvedValueOnce(null)
    const expiredResponse = await POST(
      new Request("https://somme.test/api/mobile/v1/sync", {
        method: "POST",
        body: JSON.stringify({ operations: [operation] }),
      }) as NextRequest,
    )
    expect(expiredResponse.status).toBe(401)
  })
})