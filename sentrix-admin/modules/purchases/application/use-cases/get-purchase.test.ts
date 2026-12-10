import { describe, expect, it, vi } from "vitest"
import { GetPurchaseUseCase } from "./get-purchase"
import type { PurchaseDetailsRepository } from "../ports/purchase-details-repository"

describe("GetPurchaseUseCase", () => {
  it("returns purchase when found", async () => {
    const repository: PurchaseDetailsRepository = {
      getById: vi.fn(async () => ({ id: "purchase-1" })),
    }
    const useCase = new GetPurchaseUseCase(repository)

    await expect(useCase.execute("purchase-1")).resolves.toEqual({ id: "purchase-1" })
  })

  it("throws when purchase is missing", async () => {
    const repository: PurchaseDetailsRepository = {
      getById: vi.fn(async () => null),
    }
    const useCase = new GetPurchaseUseCase(repository)

    await expect(useCase.execute("purchase-1")).rejects.toThrow("Compra no encontrada")
  })
})
