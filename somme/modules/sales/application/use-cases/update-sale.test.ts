import { describe, expect, it, vi } from "vitest"
import { UpdateSaleUseCase } from "./update-sale"
import type { PartialUpdateSaleRepository } from "../ports/update-sale-repository"

describe("UpdateSaleUseCase", () => {
  it("validates and delegates the update", async () => {
    const repository: PartialUpdateSaleRepository = {
      update: vi.fn(async () => ({ id: "sale-1" })),
    }
    const useCase = new UpdateSaleUseCase(repository)
    const input = {
      id: "sale-1",
      status: "cancelada",
    }

    await expect(useCase.execute(input)).resolves.toEqual({ id: "sale-1" })
    expect(repository.update).toHaveBeenCalledWith(input)
  })
})
