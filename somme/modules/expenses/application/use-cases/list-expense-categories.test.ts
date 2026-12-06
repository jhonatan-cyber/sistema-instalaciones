import { describe, expect, it, vi } from "vitest"
import { ListExpenseCategoriesUseCase } from "./list-expense-categories"
import type { ExpenseCategoriesQueryRepository } from "../ports/expense-categories-query-repository"

describe("ListExpenseCategoriesUseCase", () => {
  it("lists expense categories from the repository", async () => {
    const repository: ExpenseCategoriesQueryRepository = {
      list: vi.fn().mockResolvedValue(["transporte", "servicios"]),
    }

    const useCase = new ListExpenseCategoriesUseCase(repository)

    await expect(useCase.execute()).resolves.toEqual(["transporte", "servicios"])
    expect(repository.list).toHaveBeenCalledOnce()
  })
})
