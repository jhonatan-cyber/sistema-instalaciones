import { describe, expect, it, vi } from "vitest"
import { GetOpenCashRecordUseCase } from "./get-open-cash-record"
import type { OpenCashRecordQueryRepository } from "../ports/open-cash-record-query-repository"

describe("GetOpenCashRecordUseCase", () => {
  it("passes filters to the repository", async () => {
    const repository: OpenCashRecordQueryRepository = {
      getOpen: vi.fn(async () => ({ isOpen: false })),
    }
    const useCase = new GetOpenCashRecordUseCase(repository)

    const result = await useCase.execute({
      branchId: "branch-1",
      userId: "user-1",
    })

    expect(result).toEqual({ isOpen: false })
    expect(repository.getOpen).toHaveBeenCalledWith({
      branchId: "branch-1",
      userId: "user-1",
    })
  })
})
