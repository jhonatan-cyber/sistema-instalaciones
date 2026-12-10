import { describe, expect, it, vi } from "vitest"
import { UpdateExpenseUseCase } from "./update-expense"
import type { UpdateExpenseRepository } from "../ports/update-expense-repository"

describe("UpdateExpenseUseCase", () => {
  it("validates and delegates update", async () => {
    const repository: UpdateExpenseRepository = {
      update: vi.fn(async () => ({ id: "expense-1" })),
    }
    const useCase = new UpdateExpenseUseCase(repository)
    const input = {
      date: "2026-04-24",
      description: "Taxi",
      amount: 10,
      category: "transporte",
      responsibleUserId: "user-1",
      branchId: "branch-1",
    }

    await expect(useCase.execute("expense-1", input)).resolves.toEqual({
      id: "expense-1",
    })
  })
})
