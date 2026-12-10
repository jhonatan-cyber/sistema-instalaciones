import { describe, expect, it, vi } from "vitest"
import { ListCashRecordSalesUseCase } from "./list-cash-record-sales"
import type { CashRecordSalesQueryRepository } from "../ports/cash-record-sales-query-repository"

describe("ListCashRecordSalesUseCase", () => {
  it("loads sales for a cash record", async () => {
    const repository: CashRecordSalesQueryRepository = {
      listSales: vi.fn(async () => [{ id: "sale-1" }]),
    }
    const useCase = new ListCashRecordSalesUseCase(repository)

    const result = await useCase.execute("cash-1")

    expect(result).toEqual([{ id: "sale-1" }])
    expect(repository.listSales).toHaveBeenCalledWith("cash-1")
  })
})
