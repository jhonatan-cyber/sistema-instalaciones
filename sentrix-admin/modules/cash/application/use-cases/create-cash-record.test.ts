import { describe, expect, it, vi } from "vitest"
import { CreateCashRecordUseCase } from "./create-cash-record"
import type { CreateCashRecordRepository } from "../ports/create-cash-record-repository"

const validInput = {
  date: "2026-04-24",
  openingBalance: 100,
  userId: "12345678-1234-1234-1234-123456789012",
}

describe("CreateCashRecordUseCase", () => {
  it("validates and delegates creation", async () => {
    const repository: CreateCashRecordRepository = {
      create: vi.fn(async () => ({ id: "cash-1" })),
    }
    const useCase = new CreateCashRecordUseCase(repository)

    await expect(useCase.execute(validInput)).resolves.toEqual({ id: "cash-1" })
    expect(repository.create).toHaveBeenCalledWith(validInput)
  })

  it("does not call repository for invalid input", async () => {
    const repository: CreateCashRecordRepository = {
      create: vi.fn(),
    }
    const useCase = new CreateCashRecordUseCase(repository)

    await expect(useCase.execute({
      ...validInput,
      userId: "bad",
    })).rejects.toThrow("Invalid userId format")
    expect(repository.create).not.toHaveBeenCalled()
  })
})
