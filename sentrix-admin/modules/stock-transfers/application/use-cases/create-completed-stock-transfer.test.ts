import { describe, expect, it } from "vitest";
import { StockTransferDomainError } from "../../domain/errors";
import type { CreateCompletedTransferInput } from "../../domain/stock-transfer";
import type {
  CompletedStockTransferRecord,
  CreateCompletedTransferRecordInput,
  InventoryProduct,
  StockTransferRepository,
} from "../ports/stock-transfer-repository";
import { CreateCompletedStockTransferUseCase } from "./create-completed-stock-transfer";

class FakeStockTransferRepository implements StockTransferRepository {
  createdTransfers: CreateCompletedTransferRecordInput[] = [];
  products = new Map<string, InventoryProduct>();
  decrements: Array<{ productId: string; quantity: number }> = [];
  increments: Array<{ productId: string; quantity: number }> = [];

  async createCompletedTransferRecord(
    input: CreateCompletedTransferRecordInput,
  ): Promise<CompletedStockTransferRecord> {
    this.createdTransfers.push(input);
    return {
      id: "transfer-1",
      fromBranchId: input.fromBranchId,
      toBranchId: input.toBranchId,
    };
  }

  async findBranchProduct(catalogProductId: string, branchId: string) {
    return this.products.get(`${catalogProductId}:${branchId}`) ?? null;
  }

  async ensureBranchProductFromCatalog({
    catalogProductId,
    branchId,
    preferredProductId,
  }: {
    catalogProductId: string;
    branchId: string;
    preferredProductId?: string | null;
  }) {
    const preferredProduct = preferredProductId
      ? [...this.products.values()].find(
          (product) => product.id === preferredProductId,
        )
      : undefined;
    if (preferredProduct) return preferredProduct;

    const key = `${catalogProductId}:${branchId}`;
    const existing = this.products.get(key);
    if (existing) return existing;

    const created = {
      id: `product-${catalogProductId}-${branchId}`,
      name: `Product ${catalogProductId}`,
      stock: 0,
    };
    this.products.set(key, created);
    return created;
  }

  async decrementProductStock(productId: string, quantity: number) {
    this.decrements.push({ productId, quantity });
    const product = [...this.products.values()].find(
      (candidate) => candidate.id === productId,
    );
    if (!product) throw new Error(`Unknown product ${productId}`);
    product.stock -= quantity;
  }

  async incrementProductStock(productId: string, quantity: number) {
    this.increments.push({ productId, quantity });
    const product = [...this.products.values()].find(
      (candidate) => candidate.id === productId,
    );
    if (!product) throw new Error(`Unknown product ${productId}`);
    product.stock += quantity;
  }
}

function transferInput(
  overrides: Partial<CreateCompletedTransferInput> = {},
): CreateCompletedTransferInput {
  return {
    fromBranchId: "branch-a",
    toBranchId: "branch-b",
    userId: "user-1",
    items: [{ catalogProductId: "catalog-1", quantity: 3 }],
    ...overrides,
  };
}

describe("CreateCompletedStockTransferUseCase", () => {
  it("moves stock and records the completed transfer between branches", async () => {
    const repository = new FakeStockTransferRepository();
    repository.products.set("catalog-1:branch-a", {
      id: "product-origin",
      name: "Camera",
      stock: 5,
    });
    repository.products.set("catalog-1:branch-b", {
      id: "product-destination",
      name: "Camera",
      stock: 1,
    });

    const result = await new CreateCompletedStockTransferUseCase(
      repository,
    ).execute(
      transferInput({ preferredDestinationProductId: "product-destination" }),
    );

    expect(result.id).toBe("transfer-1");
    expect(repository.createdTransfers).toHaveLength(1);
    expect(repository.products.get("catalog-1:branch-a")?.stock).toBe(2);
    expect(repository.products.get("catalog-1:branch-b")?.stock).toBe(4);
    expect(repository.decrements).toEqual([
      { productId: "product-origin", quantity: 3 },
    ]);
    expect(repository.increments).toEqual([
      { productId: "product-destination", quantity: 3 },
    ]);
  });

  it("rejects a missing source product without changing stock", async () => {
    const repository = new FakeStockTransferRepository();

    await expect(
      new CreateCompletedStockTransferUseCase(repository).execute(
        transferInput(),
      ),
    ).rejects.toThrow(
      "Producto no encontrado en sucursal de origen: catalog-1",
    );

    expect(repository.createdTransfers).toHaveLength(1);
    expect(repository.products.size).toBe(0);
    expect(repository.decrements).toHaveLength(0);
    expect(repository.increments).toHaveLength(0);
  });

  it("rejects insufficient source stock without changing either branch", async () => {
    const repository = new FakeStockTransferRepository();
    repository.products.set("catalog-1:branch-a", {
      id: "product-origin",
      name: "Camera",
      stock: 2,
    });

    await expect(
      new CreateCompletedStockTransferUseCase(repository).execute(
        transferInput(),
      ),
    ).rejects.toBeInstanceOf(StockTransferDomainError);

    expect(repository.products.get("catalog-1:branch-a")?.stock).toBe(2);
    expect(repository.products.has("catalog-1:branch-b")).toBe(false);
    expect(repository.decrements).toHaveLength(0);
    expect(repository.increments).toHaveLength(0);
  });

  it("creates a destination product from the catalog when the branch has no copy", async () => {
    const repository = new FakeStockTransferRepository();
    repository.products.set("catalog-1:branch-a", {
      id: "product-origin",
      name: "Camera",
      stock: 5,
    });

    await new CreateCompletedStockTransferUseCase(repository).execute(
      transferInput(),
    );

    expect(repository.products.get("catalog-1:branch-a")?.stock).toBe(2);
    expect(repository.products.get("catalog-1:branch-b")).toEqual({
      id: "product-catalog-1-branch-b",
      name: "Product catalog-1",
      stock: 3,
    });
  });

  it("rejects a transfer to the same branch before creating a record", async () => {
    const repository = new FakeStockTransferRepository();

    await expect(
      new CreateCompletedStockTransferUseCase(repository).execute(
        transferInput({ toBranchId: "branch-a" }),
      ),
    ).rejects.toThrow(
      "Las sucursales de origen y destino deben ser diferentes",
    );

    expect(repository.createdTransfers).toHaveLength(0);
  });
});
