import { describe, expect, it, vi } from "vitest"
import { CloseCashRecordUseCase } from "./close-cash-record"
import type { CloseCashRecordRepository } from "../ports/close-cash-record-repository"

const validInput = {
  cashRecordId: "cash-1",
  finalCashCount: 100,
  closedByUserId: "user-1",
  closedByLabel: "user@test.com",
}

describe("CloseCashRecordUseCase", () => {
  it("validates and delegates close", async () => {
    const repository: CloseCashRecordRepository = {
      close: vi.fn(async () => ({ success: true })),
    }
    const useCase = new CloseCashRecordUseCase(repository)

    await expect(useCase.execute(validInput)).resolves.toEqual({ success: true })
    expect(repository.close).toHaveBeenCalledWith(validInput)
  })

  it("does not call repository for invalid input", async () => {
    const repository: CloseCashRecordRepository = {
      close: vi.fn(),
    }
    const useCase = new CloseCashRecordUseCase(repository)

    await expect(useCase.execute({
      ...validInput,
      finalCashCount: null,
    })).rejects.toThrow("Monto final es requerido")
    expect(repository.close).not.toHaveBeenCalled()
  })
})
