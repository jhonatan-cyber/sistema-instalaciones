import { describe, expect, it, vi } from "vitest"
import { ListSaleRefundsUseCase } from "./list-sale-refunds"
import type { SaleRefundQueryRepository } from "../ports/sale-refund-query-repository"

describe("ListSaleRefundsUseCase", () => {
  it("requires either saleId or cashRecordId", async () => {
    const repository: SaleRefundQueryRepository = {
      list: vi.fn(),
    }
    const useCase = new ListSaleRefundsUseCase(repository)

    await expect(useCase.execute({})).rejects.toThrow(
      "Se requiere saleId o cashRecordId",
    )
  })
})
