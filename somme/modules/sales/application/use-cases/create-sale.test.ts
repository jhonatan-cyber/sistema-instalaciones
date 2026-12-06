import { describe, expect, it, vi } from "vitest"
import { CreateSaleUseCase } from "./create-sale"
import type { CreateSaleRepository } from "../ports/create-sale-repository"

const validSale = {
  date: "2026-04-24",
  clientId: "client-1",
  sellerUserId: "seller-1",
  items: [{ productId: "product-1", quantity: 1, price: 10 }],
}

describe("CreateSaleUseCase", () => {
  it("validates before delegating to the repository", async () => {
    const repository: CreateSaleRepository = {
      create: vi.fn(async () => ({ id: "sale-1" })),
    }

    const useCase = new CreateSaleUseCase(repository)
    const result = await useCase.execute(validSale)

    expect(result).toEqual({ id: "sale-1" })
    expect(repository.create).toHaveBeenCalledWith(validSale)
  })

  it("does not call the repository when input is invalid", async () => {
    const repository: CreateSaleRepository = {
      create: vi.fn(),
    }

    const useCase = new CreateSaleUseCase(repository)

    await expect(useCase.execute({
      ...validSale,
      items: [],
    })).rejects.toThrow("La venta debe tener al menos un producto.")
    expect(repository.create).not.toHaveBeenCalled()
  })
})
