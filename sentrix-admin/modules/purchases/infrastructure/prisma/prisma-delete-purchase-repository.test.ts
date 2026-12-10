import { beforeEach, describe, expect, it, vi } from "vitest"
import { PrismaDeletePurchaseRepository } from "./prisma-delete-purchase-repository"

type DeletePurchasePrismaClient = ConstructorParameters<
  typeof PrismaDeletePurchaseRepository
>[0]

const {
  revertPurchaseStockAdjustmentsMock,
  deleteStockEntriesForPurchaseMock,
} =
  vi.hoisted(() => ({
    revertPurchaseStockAdjustmentsMock: vi.fn(),
    deleteStockEntriesForPurchaseMock: vi.fn(),
  }))

vi.mock("./purchase-stock-adjustments", () => ({
  revertPurchaseStockAdjustments: revertPurchaseStockAdjustmentsMock,
}))

vi.mock("./purchase-stock-entries", () => ({
  deleteStockEntriesForPurchase: deleteStockEntriesForPurchaseMock,
}))

describe("PrismaDeletePurchaseRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("reverts stock for active purchases", async () => {
    const purchase = {
      items: [{ productId: "product-1", quantity: 2 }],
      status: "recibida",
      total: 20,
      branchId: "branch-1",
      supplierId: "supplier-1",
    }
    const tx = {
      supplier: { update: vi.fn().mockResolvedValue({}) },
      purchase: { delete: vi.fn().mockResolvedValue({}) },
    }
    const prisma = {
      purchase: {
        findUnique: vi.fn().mockResolvedValue(purchase),
      },
      $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
    }

    const repository = new PrismaDeletePurchaseRepository(
      prisma as unknown as DeletePurchasePrismaClient,
    )

    await expect(repository.delete("purchase-1")).resolves.toEqual({
      success: true,
      cashRecordUpdated: false,
    })

    expect(revertPurchaseStockAdjustmentsMock).toHaveBeenCalledWith(tx, purchase.items)
    expect(deleteStockEntriesForPurchaseMock).toHaveBeenCalledWith(tx, "purchase-1")
  })
})
