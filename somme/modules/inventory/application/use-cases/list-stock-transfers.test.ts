import { describe, expect, it } from "vitest"
import { ListStockTransfersUseCase } from "./list-stock-transfers"
import type {
  ListedStockTransfer,
  ListStockTransfersFilters,
  StockTransferQueryRepository,
} from "../ports/stock-transfer-query-repository"

class FakeStockTransferQueryRepository implements StockTransferQueryRepository {
  filters: ListStockTransfersFilters | null = null

  async list(filters: ListStockTransfersFilters): Promise<ListedStockTransfer[]> {
    this.filters = filters
    return [
      {
        id: "transfer-1",
        fromBranchId: filters.fromBranchId ?? null,
        toBranchId: filters.toBranchId ?? null,
        status: "completed",
        fromBranch: { name: "Deposito" },
        toBranch: { name: "Sucursal" },
        userId: "user-1",
        user: { firstName: "Ada", lastName: "Lovelace" },
        notes: null,
        createdAt: new Date("2026-04-24T00:00:00.000Z"),
        items: [
          {
            id: "item-1",
            productCatalogId: "catalog-1",
            quantity: 2,
            product: { name: "Camera", code: "CAM-1" },
          },
        ],
      },
    ]
  }
}

describe("ListStockTransfersUseCase", () => {
  it("passes filters to the query repository", async () => {
    const repository = new FakeStockTransferQueryRepository()
    const useCase = new ListStockTransfersUseCase(repository)

    const result = await useCase.execute({
      fromBranchId: "branch-a",
      toBranchId: "branch-b",
    })

    expect(repository.filters).toEqual({
      fromBranchId: "branch-a",
      toBranchId: "branch-b",
    })
    expect(result[0]?.items[0]?.product).toEqual({
      name: "Camera",
      code: "CAM-1",
    })
  })
})
