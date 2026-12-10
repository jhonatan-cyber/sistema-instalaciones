import { describe, expect, it, vi } from "vitest"
import { InventoryDomainError } from "@/modules/inventory/domain/errors"
import { adjustCatalogProductStock } from "./stock-movements"

vi.mock("./catalog-sync", () => ({ syncCatalogFromLegacyProduct: vi.fn() }))

describe("adjustCatalogProductStock branch scope", () => {
  it("applies positive adjustments only to active products in the requested branch", async () => {
    const updatedProduct = { id: "product-1" }
    const tx = {
      product: {
        update: vi.fn().mockResolvedValue(updatedProduct),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: vi.fn().mockResolvedValue(updatedProduct),
      },
    }

    const result = await adjustCatalogProductStock(
      tx as never,
      "product-1",
      4,
      { branchId: "branch-1", requireActive: true },
    )

    expect(result).toBe(updatedProduct)
    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: "product-1", branchId: "branch-1", active: true },
      data: { stock: { increment: 4 } },
    })
    expect(tx.product.update).not.toHaveBeenCalled()
  })

  it("rejects an adjustment when no active product exists in the requested branch", async () => {
    const tx = {
      product: {
        update: vi.fn().mockResolvedValue({ id: "product-1" }),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        findUniqueOrThrow: vi.fn(),
      },
    }

    await expect(
      adjustCatalogProductStock(tx as never, "product-1", 4, {
        branchId: "branch-1",
        requireActive: true,
      }),
    ).rejects.toBeInstanceOf(InventoryDomainError)
    expect(tx.product.findUniqueOrThrow).not.toHaveBeenCalled()
  })
})