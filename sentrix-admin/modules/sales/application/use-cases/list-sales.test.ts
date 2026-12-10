import { describe, expect, it, vi } from "vitest"
import { ListSalesUseCase } from "./list-sales"
import type { SalesQueryRepository } from "../ports/sales-query-repository"

describe("ListSalesUseCase", () => {
  it("passes filters to the repository", async () => {
    const repository: SalesQueryRepository = {
      list: vi.fn(async () => [{ id: "sale-1" }]),
    }
    const useCase = new ListSalesUseCase(repository)

    const result = await useCase.execute({
      installerId: "installer-1",
      branchId: "branch-1",
      date: "2026-04-24",
    })

    expect(result).toEqual([{ id: "sale-1" }])
    expect(repository.list).toHaveBeenCalledWith({
      installerId: "installer-1",
      branchId: "branch-1",
      date: "2026-04-24",
    })
  })
})
