import { describe, expect, it, vi } from "vitest"
import { ListExpensesUseCase } from "./list-expenses"
import type { ExpensesQueryRepository } from "../ports/expenses-query-repository"

describe("ListExpensesUseCase", () => {
  it("passes filters to the repository", async () => {
    const repository: ExpensesQueryRepository = {
      list: vi.fn(async () => [{ id: "expense-1" }]),
    }
    const useCase = new ListExpensesUseCase(repository)

    const result = await useCase.execute({ category: "transporte" })

    expect(result).toEqual([{ id: "expense-1" }])
    expect(repository.list).toHaveBeenCalledWith({ category: "transporte" })
  })
})
