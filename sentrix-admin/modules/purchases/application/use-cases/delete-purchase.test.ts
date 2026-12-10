import { describe, expect, it, vi } from "vitest"
import { DeletePurchaseUseCase } from "./delete-purchase"
import type { DeletePurchaseRepository } from "../ports/delete-purchase-repository"

describe("DeletePurchaseUseCase", () => {
  it("delegates deletion", async () => {
    const repository: DeletePurchaseRepository = {
      delete: vi.fn(async () => ({ success: true })),
    }
    const useCase = new DeletePurchaseUseCase(repository)

    await expect(useCase.execute("purchase-1")).resolves.toEqual({ success: true })
  })
})
