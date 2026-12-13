import { beforeEach, describe, expect, it, vi } from "vitest";
import { consolidateVehicleDuplicateProducts } from "./vehicle-product-consolidation";

const mocks = vi.hoisted(() => {
  const transaction = {
    vehicleProduct: {
      findMany: vi.fn(),
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  return {
    transaction,
    runTransaction: vi.fn(),
  };
});

vi.mock("@/lib/prisma", () => ({
  prisma: { $transaction: mocks.runTransaction },
}));
vi.mock("@/lib/server/logger", () => ({ logger: { info: vi.fn() } }));

describe("consolidateVehicleDuplicateProducts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.runTransaction.mockImplementation((execute) =>
      execute(mocks.transaction),
    );
    mocks.transaction.vehicleProduct.findMany.mockResolvedValue([]);
    mocks.transaction.vehicleProduct.update.mockResolvedValue(undefined);
    mocks.transaction.vehicleProduct.deleteMany.mockResolvedValue(undefined);
  });

  it("keeps the oldest assignment, aggregates stock and deletes duplicates", async () => {
    mocks.transaction.vehicleProduct.findMany.mockResolvedValue([
      {
        id: "assignment-1",
        productId: "product-1",
        stock: 4,
        product: { catalogProductId: "catalog-1" },
      },
      {
        id: "assignment-2",
        productId: "product-2",
        stock: 5,
        product: { catalogProductId: "catalog-1" },
      },
    ]);

    await consolidateVehicleDuplicateProducts("vehicle-1");

    expect(mocks.transaction.vehicleProduct.update).toHaveBeenCalledWith({
      where: { id: "assignment-1" },
      data: { stock: 9 },
    });
    expect(mocks.transaction.vehicleProduct.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["assignment-2"] } },
    });
  });

  it("leaves unique vehicle product assignments untouched", async () => {
    mocks.transaction.vehicleProduct.findMany.mockResolvedValue([
      {
        id: "assignment-1",
        productId: "product-1",
        stock: 4,
        product: { catalogProductId: "catalog-1" },
      },
    ]);

    await consolidateVehicleDuplicateProducts("vehicle-1");

    expect(mocks.transaction.vehicleProduct.update).not.toHaveBeenCalled();
    expect(mocks.transaction.vehicleProduct.deleteMany).not.toHaveBeenCalled();
  });
});
