import { describe, expect, it, vi } from "vitest"
import { UpdateCashRecordUseCase } from "./update-cash-record"
import type { UpdateCashRecordRepository } from "../ports/update-cash-record-repository"

describe("UpdateCashRecordUseCase", () => {
  it("validates and delegates update", async () => {
    const repository: UpdateCashRecordRepository = {
      update: vi.fn(async () => ({ id: "cash-1" })),
    }
    const useCase = new UpdateCashRecordUseCase(repository)
    const input = {
      id: "cash-1",
      openingBalance: 100,
    }

    await expect(useCase.execute(input)).resolves.toEqual({ id: "cash-1" })
    expect(repository.update).toHaveBeenCalledWith(input)
  })

  it("does not call repository for invalid input", async () => {
    const repository: UpdateCashRecordRepository = {
      update: vi.fn(),
    }
    const useCase = new UpdateCashRecordUseCase(repository)

    await expect(useCase.execute({ id: "cash-1" })).rejects.toThrow(
      "No fields to update",
    )
    expect(repository.update).not.toHaveBeenCalled()
  })
})
