import { describe, expect, it, vi } from "vitest"
import { DeleteSaleUseCase } from "./delete-sale"
import type { DeleteSaleRepository } from "../ports/delete-sale-repository"

describe("DeleteSaleUseCase", () => {
  it("delegates deletion", async () => {
    const repository: DeleteSaleRepository = {
      delete: vi.fn(async () => ({ message: "Venta eliminada correctamente" })),
    }
    const useCase = new DeleteSaleUseCase(repository)

    await expect(useCase.execute("sale-1")).resolves.toEqual({
      message: "Venta eliminada correctamente",
    })
  })
})
