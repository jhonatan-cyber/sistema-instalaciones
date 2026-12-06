import { describe, expect, it, vi } from "vitest"
import { GetReportsInventoryUseCase } from "./get-reports-inventory"
import type { ReportsInventoryQueryRepository } from "../ports/reports-inventory-query-repository"

describe("GetReportsInventoryUseCase", () => {
  it("delegates inventory report query", async () => {
    const repository: ReportsInventoryQueryRepository = {
      getReport: vi.fn().mockResolvedValue({
        totalProducts: 1,
        totalValue: 10,
        totalSaleValue: 20,
        potentialProfit: 10,
        lowStockCount: 0,
        outOfStockCount: 0,
        productsByCategory: [],
        productsByBranch: [],
        lowStockProducts: [],
        outOfStockProducts: [],
        rotation: [],
        productList: [],
      }),
    }

    const useCase = new GetReportsInventoryUseCase(repository)
    const filters = { branchId: "branch-1", categoryId: "category-1" }

    await expect(useCase.execute(filters)).resolves.toEqual({
      totalProducts: 1,
      totalValue: 10,
      totalSaleValue: 20,
      potentialProfit: 10,
      lowStockCount: 0,
      outOfStockCount: 0,
      productsByCategory: [],
      productsByBranch: [],
      lowStockProducts: [],
      outOfStockProducts: [],
      rotation: [],
      productList: [],
    })
    expect(repository.getReport).toHaveBeenCalledWith(filters)
  })
})
