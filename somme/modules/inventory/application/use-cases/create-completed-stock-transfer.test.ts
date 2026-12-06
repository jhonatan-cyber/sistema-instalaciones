import { describe, expect, it } from "vitest"
import { CreateCompletedStockTransferUseCase, type StockMovementService } from "./create-completed-stock-transfer"
import type {
  CompletedStockTransferRecord,
  InventoryProduct,
  StockTransferRepository,
} from "../ports/stock-transfer-repository"
import type { StockAdjustmentReason } from "../../domain/types/stock-movement"

class FakeStockMovementService implements StockMovementService {
  available = new Map<string, number>()

  async validateStockAvailability(
    catalogProductId: string,
    branchId: string,
    quantity: number,
  ): Promise<boolean> {
    const available = this.available.get(`${catalogProductId}:${branchId}`) ?? 0
    return available >= quantity
  }

  async adjustStock(): Promise<void> {
    // no-op for tests
  }
}

class FakeStockTransferRepository implements StockTransferRepository {
  transfer: CompletedStockTransferRecord = {
    id: "transfer-1",
    fromBranchId: "branch-a",
    toBranchId: "branch-b",
  }

  products = new Map<string, InventoryProduct>()
  incremented: Array<{ productId: string; quantity: number }> = []

  async createCompletedTransferRecord() {
    return this.transfer
  }

  async findBranchProduct(catalogProductId: string, branchId: string) {
    return this.products.get(`${catalogProductId}:${branchId}`) ?? null
  }

  async ensureBranchProductFromCatalog({ catalogProductId, branchId }: {
    catalogProductId: string
    branchId: string
  }) {
    const existing = this.products.get(`${catalogProductId}:${branchId}`)
    if (existing) {
      return existing
    }

    const created = {
      id: `created-${catalogProductId}-${branchId}`,
      name: "Created product",
      stock: 0,
    }
    this.products.set(`${catalogProductId}:${branchId}`, created)
    return created
  }

  async incrementProductStock(productId: string, quantity: number) {
    this.incremented.push({ productId, quantity })
  }

  async decrementProductStock(productId: string, quantity: number) {
    // no-op
  }
}

describe("CreateCompletedStockTransferUseCase", () => {
  it("moves stock between different branches", async () => {
    const repository = new FakeStockTransferRepository()
    const stockService = new FakeStockMovementService()
    stockService.available.set("catalog-1:branch-a", 5)
    repository.products.set("catalog-1:branch-b", {
      id: "product-destination",
      name: "Camera",
      stock: 1,
    })

    const useCase = new CreateCompletedStockTransferUseCase(repository, stockService)

    const result = await useCase.execute({
      fromBranchId: "branch-a",
      toBranchId: "branch-b",
      userId: "user-1",
      items: [{ catalogProductId: "catalog-1", quantity: 3 }],
    })

    expect(result.id).toBe("transfer-1")
    expect(repository.incremented).toEqual([{ productId: "product-destination", quantity: 3 }])
  })

  it("rejects transfers between the same branch", async () => {
    const repository = new FakeStockTransferRepository()
    const stockService = new FakeStockMovementService()
    const useCase = new CreateCompletedStockTransferUseCase(repository, stockService)

    await expect(useCase.execute({
      fromBranchId: "branch-a",
      toBranchId: "branch-a",
      userId: "user-1",
      items: [{ catalogProductId: "catalog-1", quantity: 1 }],
    })).rejects.toThrow("Las sucursales de origen y destino deben ser diferentes")
  })

  it("rejects insufficient stock", async () => {
    const repository = new FakeStockTransferRepository()
    const stockService = new FakeStockMovementService()
    stockService.available.set("catalog-1:branch-a", 1) // only 1 available

    const useCase = new CreateCompletedStockTransferUseCase(repository, stockService)

    await expect(useCase.execute({
      fromBranchId: "branch-a",
      toBranchId: "branch-b",
      userId: "user-1",
      items: [{ catalogProductId: "catalog-1", quantity: 3 }],
    })).rejects.toThrow("Stock insuficiente en sucursal de origen para: catalog-1")
  })
})