import { describe, expect, it, vi } from "vitest"
import { UpdateSaleInstallationUseCase } from "./update-sale-installation"
import type { UpdateSaleInstallationRepository } from "../ports/update-sale-installation-repository"

describe("UpdateSaleInstallationUseCase", () => {
  it("validates and delegates installation updates", async () => {
    const repository: UpdateSaleInstallationRepository = {
      updateStatus: vi.fn(async () => ({ id: "sale-1" })),
    }
    const useCase = new UpdateSaleInstallationUseCase(repository)

    await expect(
      useCase.execute({ saleId: "sale-1", status: "finalizada" }),
    ).resolves.toEqual({ id: "sale-1" })
  })
})
