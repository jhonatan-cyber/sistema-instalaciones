import { beforeEach, describe, expect, it, vi } from "vitest"
import { PrismaCreatePurchaseRepository } from "./prisma-create-purchase-repository"

type CreatePurchasePrismaClient = ConstructorParameters<
  typeof PrismaCreatePurchaseRepository
>[0]

const {
  applyPurchaseStockAdjustmentsMock,
  createStockEntriesForPurchaseMock,
  resolvePurchaseItemsForBranchMock,
} = vi.hoisted(() => ({
  applyPurchaseStockAdjustmentsMock: vi.fn(),
  createStockEntriesForPurchaseMock: vi.fn(),
  resolvePurchaseItemsForBranchMock: vi.fn(),
}))

vi.mock("./purchase-stock-adjustments", () => ({
  applyPurchaseStockAdjustments: applyPurchaseStockAdjustmentsMock,
  resolvePurchaseItemsForBranch: resolvePurchaseItemsForBranchMock,
}))

vi.mock("./purchase-stock-entries", () => ({
  createStockEntriesForPurchase: createStockEntriesForPurchaseMock,
}))

describe("PrismaCreatePurchaseRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    resolvePurchaseItemsForBranchMock.mockImplementation(async (_tx, items) => items)
  })

  it("updates stock for active purchases", async () => {
    const purchase = { id: "purchase-1" }
    const tx = {
      purchase: { create: vi.fn().mockResolvedValue(purchase) },
      supplier: { update: vi.fn().mockResolvedValue({}) },
      cashRecord: { findFirst: vi.fn().mockResolvedValue(null) },
      cashMovement: {
        create: vi.fn().mockResolvedValue({}),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUnique: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockResolvedValue({}),
      },
    }
    const prisma = {
      supplier: {
        findFirst: vi.fn().mockResolvedValue({ id: "supplier-1" }),
      },
      product: {
        findMany: vi.fn().mockResolvedValue([{ id: "product-1", catalogProductId: null }]),
      },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
    }

    const repository = new PrismaCreatePurchaseRepository(
      prisma as unknown as CreatePurchasePrismaClient,
    )
    const input = {
      date: "2026-04-24",
      supplierId: "Acme",
      buyerUserId: "buyer-1",
      branchId: "branch-1",
      items: [{ productId: "product-1", quantity: 2, price: 10, subtotal: 20 }],
      subtotal: 20,
      tax: 0,
      total: 20,
      paymentMethod: "efectivo",
      status: "recibida",
    }

    await expect(repository.create(input)).resolves.toEqual({
      id: "purchase-1",
      cashRecordUpdated: false,
    })

    expect(applyPurchaseStockAdjustmentsMock).toHaveBeenCalledWith(tx, input.items)
    expect(createStockEntriesForPurchaseMock).toHaveBeenCalledOnce()
  })

  it("skips stock updates for cancelled purchases", async () => {
    const tx = {
      purchase: { create: vi.fn().mockResolvedValue({ id: "purchase-2" }) },
      supplier: { update: vi.fn().mockResolvedValue({}) },
      cashRecord: { findFirst: vi.fn().mockResolvedValue(null) },
      cashMovement: {
        create: vi.fn().mockResolvedValue({}),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUnique: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockResolvedValue({}),
      },
    }
    const prisma = {
      supplier: {
        findFirst: vi.fn().mockResolvedValue({ id: "supplier-1" }),
      },
      product: {
        findMany: vi.fn().mockResolvedValue([{ id: "product-1", catalogProductId: null }]),
      },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
    }

    const repository = new PrismaCreatePurchaseRepository(
      prisma as unknown as CreatePurchasePrismaClient,
    )
    const input = {
      date: "2026-04-24",
      supplierId: "Acme",
      buyerUserId: "buyer-1",
      branchId: "branch-1",
      items: [{ productId: "product-1", quantity: 1, price: 10, subtotal: 10 }],
      subtotal: 10,
      tax: 0,
      total: 10,
      paymentMethod: "efectivo",
      status: "cancelada",
    }

    await expect(repository.create(input)).resolves.toEqual({
      id: "purchase-2",
      cashRecordUpdated: false,
    })

    expect(applyPurchaseStockAdjustmentsMock).not.toHaveBeenCalled()
    expect(createStockEntriesForPurchaseMock).not.toHaveBeenCalled()
  })
})
