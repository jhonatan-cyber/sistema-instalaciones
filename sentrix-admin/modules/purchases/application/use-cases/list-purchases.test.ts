import { describe, expect, it, vi } from "vitest"
import { ListPurchasesUseCase } from "./list-purchases"
import type { PurchasesQueryRepository } from "../ports/purchases-query-repository"

describe("ListPurchasesUseCase", () => {
  it("passes filters to the repository", async () => {
    const repository: PurchasesQueryRepository = {
      list: vi.fn(async () => [{ id: "purchase-1" }]),
    }
    const useCase = new ListPurchasesUseCase(repository)

    const result = await useCase.execute({ status: "pendiente" })

    expect(result).toEqual([{ id: "purchase-1" }])
    expect(repository.list).toHaveBeenCalledWith({ status: "pendiente" })
  })
})
