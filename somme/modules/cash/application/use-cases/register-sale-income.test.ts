import { describe, expect, it, vi } from "vitest"
import { RegisterSaleIncomeUseCase } from "./register-sale-income"
import type { RegisterSaleIncomeRepository } from "../ports/register-sale-income-repository"

describe("RegisterSaleIncomeUseCase", () => {
  it("delegates income registration", async () => {
    const repository: RegisterSaleIncomeRepository = {
      register: vi.fn(async () => undefined),
    }
    const useCase = new RegisterSaleIncomeUseCase(repository)
    const input = {
      cashRecordId: "cash-1",
      paymentMethod: "qr",
      total: 100,
      saleId: "sale-1",
      clientName: "Ada",
      timestamp: "2026-04-24T10:00:00.000Z",
    }

    await expect(useCase.execute(input)).resolves.toBeUndefined()
    expect(repository.register).toHaveBeenCalledWith(input)
  })
})
