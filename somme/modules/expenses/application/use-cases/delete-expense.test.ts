import { describe, expect, it, vi } from "vitest"
import { DeleteExpenseUseCase } from "./delete-expense"
import type { DeleteExpenseRepository } from "../ports/delete-expense-repository"

describe("DeleteExpenseUseCase", () => {
  it("delegates deletion", async () => {
    const repository: DeleteExpenseRepository = {
      delete: vi.fn(async () => ({ success: true })),
    }
    const useCase = new DeleteExpenseUseCase(repository)

    await expect(useCase.execute("expense-1")).resolves.toEqual({ success: true })
  })
})
