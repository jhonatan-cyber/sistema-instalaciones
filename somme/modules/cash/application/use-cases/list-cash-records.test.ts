import { describe, expect, it, vi } from "vitest"
import { ListCashRecordsUseCase } from "./list-cash-records"
import type { CashRecordQueryRepository } from "../ports/cash-record-query-repository"

describe("ListCashRecordsUseCase", () => {
  it("passes filters to the query repository", async () => {
    const repository: CashRecordQueryRepository = {
      list: vi.fn(async () => [{ id: "cash-1" }]),
    }
    const useCase = new ListCashRecordsUseCase(repository)

    const result = await useCase.execute({ status: "open" })

    expect(result).toEqual([{ id: "cash-1" }])
    expect(repository.list).toHaveBeenCalledWith({ status: "open" })
  })
})
