import { describe, expect, it, vi } from "vitest"
import { RegisterSaleRefundUseCase } from "./register-sale-refund"
import type { RegisterSaleRefundRepository } from "../ports/register-sale-refund-repository"

describe("RegisterSaleRefundUseCase", () => {
  it("validates and delegates refund registration", async () => {
    const repository: RegisterSaleRefundRepository = {
      register: vi.fn(async () => ({ success: true })),
    }
    const useCase = new RegisterSaleRefundUseCase(repository)
    const input = {
      saleId: "sale-1",
      amount: 10,
    }

    await expect(useCase.execute(input)).resolves.toEqual({ success: true })
    expect(repository.register).toHaveBeenCalledWith(input)
  })
})
