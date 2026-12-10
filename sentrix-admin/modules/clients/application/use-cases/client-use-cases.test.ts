import { describe, expect, it, vi } from "vitest"
import { UpdateClientUseCase } from "./client-use-cases"

describe("UpdateClientUseCase", () => {
  it("accepts the client's credit limit and ignores balance updates", async () => {
    const update = vi.fn().mockResolvedValue({
      id: "client-1",
      firstName: "Ana",
      lastName: "Pérez",
      ci: null,
      phone: null,
      address: null,
      totalPurchases: 0,
      creditLimit: 1000,
      creditBalance: 0,
      active: true,
      createdAt: new Date().toISOString(),
    })
    const useCase = new UpdateClientUseCase({ update })

    await useCase.execute("client-1", {
      firstName: "Ana",
      lastName: "Pérez",
      creditLimit: 1000,
      creditBalance: 250,
    })

    expect(update).toHaveBeenCalledWith("client-1", {
      firstName: "Ana",
      lastName: "Pérez",
      creditLimit: 1000,
    })
  })
})