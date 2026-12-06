import { describe, expect, it, vi } from "vitest"
import { GetSaleUseCase } from "./get-sale"
import type { SaleDetailsRepository } from "../ports/sale-details-repository"

describe("GetSaleUseCase", () => {
  it("returns a sale when found", async () => {
    const repository: SaleDetailsRepository = {
      getById: vi.fn(async () => ({ id: "sale-1" })),
    }
    const useCase = new GetSaleUseCase(repository)

    await expect(useCase.execute("sale-1")).resolves.toEqual({ id: "sale-1" })
  })

  it("throws when the sale does not exist", async () => {
    const repository: SaleDetailsRepository = {
      getById: vi.fn(async () => null),
    }
    const useCase = new GetSaleUseCase(repository)

    await expect(useCase.execute("sale-1")).rejects.toThrow("Venta no encontrada")
  })
})
