import { describe, expect, it, vi } from "vitest"
import { UpdatePurchaseUseCase } from "./update-purchase"
import type { UpdatePurchaseRepository } from "../ports/update-purchase-repository"

describe("UpdatePurchaseUseCase", () => {
  it("validates and delegates update", async () => {
    const repository: UpdatePurchaseRepository = {
      update: vi.fn(async () => ({ id: "purchase-1" })),
    }
    const useCase = new UpdatePurchaseUseCase(repository)
    const input = {
      date: "2026-04-24",
      supplierId: "supplier-1",
      buyerUserId: "buyer-1",
      branchId: "branch-1",
      items: [{ productId: "product-1", quantity: 1, price: 10, subtotal: 10 }],
      subtotal: 10,
      total: 10,
      paymentMethod: "efectivo",
    }

    await expect(useCase.execute("purchase-1", input)).resolves.toEqual({
      id: "purchase-1",
    })
  })
})
