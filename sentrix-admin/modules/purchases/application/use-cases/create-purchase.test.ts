import { describe, expect, it, vi } from "vitest"
import { CreatePurchaseUseCase } from "./create-purchase"
import type { CreatePurchaseRepository } from "../ports/create-purchase-repository"

describe("CreatePurchaseUseCase", () => {
  it("validates and delegates purchase creation", async () => {
    const repository: CreatePurchaseRepository = {
      create: vi.fn(async () => ({ id: "purchase-1" })),
    }
    const useCase = new CreatePurchaseUseCase(repository)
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

    await expect(useCase.execute(input)).resolves.toEqual({ id: "purchase-1" })
    expect(repository.create).toHaveBeenCalledWith(input)
  })
})
