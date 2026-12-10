import { beforeEach, describe, expect, it, vi } from "vitest"
import { PrismaUpdatePurchaseRepository } from "./prisma-update-purchase-repository"

type UpdatePurchasePrismaClient = ConstructorParameters<
  typeof PrismaUpdatePurchaseRepository
>[0]

const {
  applyPurchaseStockAdjustmentsMock,
  revertPurchaseStockAdjustmentsMock,
  createStockEntriesForPurchaseMock,
  deleteStockEntriesForPurchaseMock,
  resolvePurchaseItemsForBranchMock,
} = vi.hoisted(() => ({
  applyPurchaseStockAdjustmentsMock: vi.fn(),
  revertPurchaseStockAdjustmentsMock: vi.fn(),
  createStockEntriesForPurchaseMock: vi.fn(),
  deleteStockEntriesForPurchaseMock: vi.fn(),
  resolvePurchaseItemsForBranchMock: vi.fn(),
}))

vi.mock("./purchase-stock-adjustments", () => ({
  applyPurchaseStockAdjustments: applyPurchaseStockAdjustmentsMock,
  revertPurchaseStockAdjustments: revertPurchaseStockAdjustmentsMock,
  resolvePurchaseItemsForBranch: resolvePurchaseItemsForBranchMock,
}))

vi.mock("./purchase-stock-entries", () => ({
  createStockEntriesForPurchase: createStockEntriesForPurchaseMock,
  deleteStockEntriesForPurchase: deleteStockEntriesForPurchaseMock,
}))

describe("PrismaUpdatePurchaseRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resolvePurchaseItemsForBranchMock.mockImplementation(async (_tx, items) => items)
  })

  it("syncs stock when an active purchase changes", async () => {
    const oldPurchase = {
      supplierId: "supplier-1",
      total: 20,
      status: "recibida",
      items: [{ productId: "product-1", quantity: 2 }],
    }
    const updatedPurchase = { id: "purchase-1" }
    const tx = {
      purchase: {
        findUnique: vi.fn().mockResolvedValue(oldPurchase),
        update: vi.fn().mockResolvedValue(updatedPurchase),
      },
      purchaseItem: { deleteMany: vi.fn().mockResolvedValue({}) },
      supplier: { update: vi.fn().mockResolvedValue({}) },
      cashRecord: { findFirst: vi.fn().mockResolvedValue(null) },
      cashMovement: {
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({}),
        update: vi.fn().mockResolvedValue({}),
      },
    }
    const findUniqueMock = vi
      .fn()
      .mockResolvedValueOnce({ total: 20, status: "recibida", branchId: "branch-1" })

    const prisma = {
      supplier: {
        findFirst: vi.fn().mockResolvedValue({ id: "supplier-1" }),
      },
      product: {
        findMany: vi.fn().mockResolvedValue([{ id: "product-1", catalogProductId: null }]),
      },
      purchase: {
        findUnique: findUniqueMock,
      },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
    }

    const repository = new PrismaUpdatePurchaseRepository(
      prisma as unknown as UpdatePurchasePrismaClient,
    )
    const input = {
      date: "2026-04-24",
      supplierId: "Acme",
      buyerUserId: "buyer-1",
      branchId: "branch-2",
      items: [{ productId: "product-1", quantity: 3, price: 10, subtotal: 30 }],
      subtotal: 30,
      tax: 0,
      total: 30,
      paymentMethod: "efectivo",
      status: "recibida",
    }

    await expect(repository.update("purchase-1", input)).resolves.toEqual({
      id: "purchase-1",
      cashRecordUpdated: false,
    })

    expect(revertPurchaseStockAdjustmentsMock).toHaveBeenCalledWith(tx, oldPurchase.items)
    expect(applyPurchaseStockAdjustmentsMock).toHaveBeenCalledWith(tx, input.items)
    expect(deleteStockEntriesForPurchaseMock).toHaveBeenCalledWith(tx, "purchase-1")
    expect(createStockEntriesForPurchaseMock).toHaveBeenCalledOnce()
  })
})
