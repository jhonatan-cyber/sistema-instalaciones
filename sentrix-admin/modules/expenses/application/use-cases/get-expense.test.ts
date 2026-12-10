import { describe, expect, it, vi } from "vitest"
import { GetExpenseUseCase } from "./get-expense"
import type { ExpenseDetailsRepository } from "../ports/expense-details-repository"

describe("GetExpenseUseCase", () => {
  it("returns expense when found", async () => {
    const repository: ExpenseDetailsRepository = {
      getById: vi.fn(async () => ({ id: "expense-1" })),
    }
    const useCase = new GetExpenseUseCase(repository)

    await expect(useCase.execute("expense-1")).resolves.toEqual({ id: "expense-1" })
  })
})
