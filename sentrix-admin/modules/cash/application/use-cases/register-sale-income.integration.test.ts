import { describe, expect, it, vi } from "vitest"
import { RegisterSaleIncomeUseCase } from "./register-sale-income"
import type { RegisterSaleIncomeRepository } from "../ports/register-sale-income-repository"

describe("RegisterSaleIncomeUseCase integration shape", () => {
  it("passes sale income payload as-is", async () => {
    const repository: RegisterSaleIncomeRepository = {
      register: vi.fn(async () => undefined),
    }
    const useCase = new RegisterSaleIncomeUseCase(repository)
    const input = {
      cashRecordId: "cash-1",
      paymentMethod: "efectivo",
      total: 50,
      saleId: "sale-1",
      clientName: "Cliente",
      timestamp: "2026-04-24T10:00:00.000Z",
    }

    await useCase.execute(input)

    expect(repository.register).toHaveBeenCalledWith(input)
  })

  it("pasa los pagos divididos con sus montos por método", async () => {
    const repository: RegisterSaleIncomeRepository = {
      register: vi.fn(async () => undefined),
    }
    const useCase = new RegisterSaleIncomeUseCase(repository)
    const input = {
      cashRecordId: "cash-1",
      paymentMethod: "mixto",
      payments: [
        { method: "efectivo", amount: 50 },
        { method: "qr", amount: 80 },
      ],
      total: 130,
      saleId: "sale-1",
      clientName: "Cliente",
      timestamp: "2026-04-24T10:00:00.000Z",
    }

    await useCase.execute(input)

    expect(repository.register).toHaveBeenCalledWith(input)
  })
})
