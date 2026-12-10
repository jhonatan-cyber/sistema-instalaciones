import { describe, expect, it, vi } from "vitest"
import { CreateExpenseUseCase } from "./create-expense"
import type { CreateExpenseRepository } from "../ports/create-expense-repository"

describe("CreateExpenseUseCase", () => {
  it("validates and delegates expense creation", async () => {
    const repository: CreateExpenseRepository = {
      create: vi.fn(async () => ({ id: "expense-1" })),
    }
    const useCase = new CreateExpenseUseCase(repository)
    const input = {
      date: "2026-04-24",
      description: "Taxi",
      amount: 10,
      category: "transporte",
      responsibleUserId: "user-1",
      branchId: "branch-1",
    }

    await expect(useCase.execute(input)).resolves.toEqual({ id: "expense-1" })
  })
})
