import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  withdrawalFindManyMock,
  withdrawalCountMock,
  withdrawalFindUniqueMock,
  productFindUniqueMock,
  userFindUniqueMock,
  vehiculoFindFirstMock,
  branchFindUniqueMock,
  transactionMock,
  adjustStockMock,
  supplyVehicleStockMock,
} = vi.hoisted(() => ({
  withdrawalFindManyMock: vi.fn(),
  withdrawalCountMock: vi.fn(),
  withdrawalFindUniqueMock: vi.fn(),
  productFindUniqueMock: vi.fn(),
  userFindUniqueMock: vi.fn(),
  vehiculoFindFirstMock: vi.fn(),
  branchFindUniqueMock: vi.fn(),
  transactionMock: vi.fn(),
  adjustStockMock: vi.fn().mockResolvedValue(undefined),
  supplyVehicleStockMock: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    withdrawal: {
      findMany: withdrawalFindManyMock,
      count: withdrawalCountMock,
      findUnique: withdrawalFindUniqueMock,
    },
    product: {
      findUnique: productFindUniqueMock,
    },
    user: {
      findUnique: userFindUniqueMock,
    },
    vehiculo: {
      findFirst: vehiculoFindFirstMock,
    },
    branch: {
      findUnique: branchFindUniqueMock,
    },
    $transaction: transactionMock,
  },
}));

vi.mock(
  "@/modules/inventory/infrastructure/services/StockMovementService",
  () => ({
    StockMovementService: vi.fn().mockImplementation(() => ({
      adjustStock: adjustStockMock,
    })),
  }),
);

vi.mock(
  "@/modules/products-vehicles/infrastructure/services/VehicleStockService",
  () => ({
    supplyVehicleStock: supplyVehicleStockMock,
  }),
);

describe("PrismaCreateWithdrawalRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("adjusts stock through the inventory adapter when creating withdrawals", async () => {
    productFindUniqueMock.mockResolvedValue({
      id: "product-1",
      catalogProductId: "catalog-1",
    });
    userFindUniqueMock.mockResolvedValue({ id: "user-1", status: "active" });
    vehiculoFindFirstMock.mockResolvedValue(null);

    const tx = {
      product: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ catalogProductId: "catalog-1" }),
        findFirst: vi.fn().mockResolvedValue({
          id: "product-1",
          catalogProductId: "catalog-1",
          stock: 100,
          name: "Test Product",
        }),
        update: vi.fn().mockResolvedValue({
          id: "product-1",
          stock: 98,
          catalogProductId: "catalog-1",
        }),
        findMany: vi.fn().mockResolvedValue([]),
      },
      withdrawal: {
        create: vi.fn().mockResolvedValue({
          id: "withdrawal-1",
          productId: "product-1",
          productCatalogId: "catalog-1",
          quantity: 2,
          userId: "user-1",
          reason: "Ajuste",
          notes: null,
          branchId: "branch-1",
          status: "completed",
          date: new Date("2026-04-25T00:00:00.000Z"),
          createdAt: new Date("2026-04-25T00:00:00.000Z"),
          user: { firstName: "Ana", lastName: "Perez" },
          branch: { name: "Central" },
        }),
      },
      productCatalog: {
        findUnique: vi.fn().mockResolvedValue({ id: "catalog-1" }),
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockResolvedValue({ id: "catalog-1" }),
        create: vi.fn().mockResolvedValue({ id: "catalog-1" }),
      },
      productBranchInventory: {
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockResolvedValue({}),
        create: vi.fn().mockResolvedValue({}),
      },
      vehiculo: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
      branch: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
    };

    transactionMock.mockImplementation(async (callback) => callback(tx));

    const { PrismaCreateWithdrawalRepository } =
      await import("./prisma-withdrawal-repository");
    const repository = new PrismaCreateWithdrawalRepository();

    const result = await repository.create({
      products: [{ productId: "product-1", quantity: 2 }],
      userId: "user-1",
      reason: "Ajuste",
      branchId: "branch-1",
      status: "completed",
    });

    expect(result).toEqual(
      expect.objectContaining({
        id: "withdrawal-1",
        productId: "product-1",
        quantity: 2,
      }),
    );

    // Stock adjustment was called
    expect(adjustStockMock).toHaveBeenCalled();

    // No vehicle auto-registration (vehiculo.findFirst returned null)
    expect(supplyVehicleStockMock).not.toHaveBeenCalled();
  });

  it("auto-registers products to vehicle when user has an active vehicle", async () => {
    productFindUniqueMock.mockResolvedValue({
      id: "product-1",
      catalogProductId: "catalog-1",
    });
    userFindUniqueMock.mockResolvedValue({ id: "user-1", status: "active" });
    vehiculoFindFirstMock.mockResolvedValue({
      id: "vehicle-1",
      placa: "ABC-123",
    });
    branchFindUniqueMock.mockResolvedValue({ name: "Central" });

    const tx = {
      product: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ catalogProductId: "catalog-1" }),
        findFirst: vi.fn().mockResolvedValue({
          id: "product-1",
          catalogProductId: "catalog-1",
          stock: 100,
          name: "Test Product",
        }),
        update: vi.fn().mockResolvedValue({
          id: "product-1",
          stock: 98,
          catalogProductId: "catalog-1",
        }),
        findMany: vi.fn().mockResolvedValue([]),
      },
      withdrawal: {
        create: vi.fn().mockResolvedValue({
          id: "withdrawal-1",
          productId: "product-1",
          productCatalogId: "catalog-1",
          quantity: 2,
          userId: "user-1",
          reason: "Ajuste",
          notes: null,
          branchId: "branch-1",
          status: "completed",
          date: new Date("2026-04-25T00:00:00.000Z"),
          createdAt: new Date("2026-04-25T00:00:00.000Z"),
          user: { firstName: "Ana", lastName: "Perez" },
          branch: { name: "Central" },
        }),
      },
      productCatalog: {
        findUnique: vi.fn().mockResolvedValue({ id: "catalog-1" }),
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockResolvedValue({ id: "catalog-1" }),
        create: vi.fn().mockResolvedValue({ id: "catalog-1" }),
      },
      productBranchInventory: {
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockResolvedValue({}),
        create: vi.fn().mockResolvedValue({}),
      },
      vehiculo: {
        findFirst: vi.fn().mockResolvedValue({
          id: "vehicle-1",
          placa: "ABC-123",
        }),
      },
      branch: {
        findUnique: vi.fn().mockResolvedValue({ name: "Central" }),
      },
    };

    transactionMock.mockImplementation(async (callback) => callback(tx));

    const { PrismaCreateWithdrawalRepository } =
      await import("./prisma-withdrawal-repository");
    const repository = new PrismaCreateWithdrawalRepository();

    await repository.create({
      products: [{ productId: "product-1", quantity: 2 }],
      userId: "user-1",
      reason: "Ajuste",
      branchId: "branch-1",
      status: "completed",
    });

    // Vehicle auto-registration should have been called
    expect(supplyVehicleStockMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tx,
        vehicleId: "vehicle-1",
        productId: "product-1",
        quantity: 2,
        userId: "user-1",
      }),
    );
  });
});

describe("PrismaUpdateWithdrawalRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("restores stock when cancelling a completed withdrawal", async () => {
    withdrawalFindUniqueMock.mockResolvedValueOnce({
      id: "withdrawal-1",
      productId: "product-1",
      productCatalogId: "catalog-1",
      quantity: 2,
      branchId: "branch-1",
      status: "completed",
    });

    const tx = {
      withdrawal: {
        update: vi.fn().mockResolvedValue({
          id: "withdrawal-1",
          productId: "product-1",
          productCatalogId: "catalog-1",
          quantity: 2,
          userId: "user-1",
          reason: "Ajuste",
          notes: null,
          branchId: "branch-1",
          status: "cancelled",
          date: new Date("2026-04-25T00:00:00.000Z"),
          createdAt: new Date("2026-04-25T00:00:00.000Z"),
          user: { firstName: "Ana", lastName: "Perez" },
          deliveredByUser: null,
          branch: { id: "branch-1", name: "Central" },
          product: { name: "Test Product", code: "T-01", unit: "unid." },
        }),
      },
      product: {
        findUnique: vi.fn(),
      },
    };

    transactionMock.mockImplementation(async (callback) => callback(tx));

    const { PrismaUpdateWithdrawalRepository } =
      await import("./prisma-withdrawal-repository");
    const repository = new PrismaUpdateWithdrawalRepository();

    const result = await repository.update("withdrawal-1", {
      userId: "user-1",
      status: "cancelled",
    });

    expect(result.status).toBe("cancelled");
    expect(adjustStockMock).toHaveBeenCalledWith(
      "catalog-1",
      "branch-1",
      2,
      "withdrawal",
    );
  });

  it("does not restore stock again when withdrawal is already cancelled", async () => {
    withdrawalFindUniqueMock.mockResolvedValueOnce({
      id: "withdrawal-1",
      productId: "product-1",
      productCatalogId: "catalog-1",
      quantity: 2,
      branchId: "branch-1",
      status: "cancelled",
    });

    const tx = {
      withdrawal: {
        update: vi.fn().mockResolvedValue({
          id: "withdrawal-1",
          productId: "product-1",
          productCatalogId: "catalog-1",
          quantity: 2,
          userId: "user-1",
          reason: "Ajuste",
          notes: null,
          branchId: "branch-1",
          status: "cancelled",
          date: new Date("2026-04-25T00:00:00.000Z"),
          createdAt: new Date("2026-04-25T00:00:00.000Z"),
          user: { firstName: "Ana", lastName: "Perez" },
          deliveredByUser: null,
          branch: { id: "branch-1", name: "Central" },
          product: { name: "Test Product", code: "T-01", unit: "unid." },
        }),
      },
      product: {
        findUnique: vi.fn(),
      },
    };

    transactionMock.mockImplementation(async (callback) => callback(tx));

    const { PrismaUpdateWithdrawalRepository } =
      await import("./prisma-withdrawal-repository");
    const repository = new PrismaUpdateWithdrawalRepository();

    await repository.update("withdrawal-1", {
      userId: "user-1",
      status: "cancelled",
    });

    expect(adjustStockMock).not.toHaveBeenCalled();
  });

  it("adjusts stock correctly when changing product in an existing withdrawal", async () => {
    withdrawalFindUniqueMock.mockResolvedValueOnce({
      id: "withdrawal-1",
      productId: "product-1",
      productCatalogId: "catalog-1",
      quantity: 2,
      branchId: "branch-1",
      status: "completed",
    });

    const tx = {
      withdrawal: {
        update: vi
          .fn()
          .mockResolvedValueOnce({
            id: "withdrawal-1",
            productId: "product-1",
            productCatalogId: "catalog-1",
            quantity: 2,
            userId: "user-1",
            reason: "Ajuste",
            notes: null,
            branchId: "branch-1",
            status: "completed",
            date: new Date("2026-04-25T00:00:00.000Z"),
            createdAt: new Date("2026-04-25T00:00:00.000Z"),
            user: { firstName: "Ana", lastName: "Perez" },
            deliveredByUser: null,
            branch: { id: "branch-1", name: "Central" },
            product: { name: "Test Product", code: "T-01", unit: "unid." },
          })
          .mockResolvedValueOnce({ id: "withdrawal-1" }),
      },
      product: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ catalogProductId: "catalog-2" })
          .mockResolvedValueOnce({ catalogProductId: "catalog-2" }),
      },
    };

    productFindUniqueMock.mockResolvedValueOnce({
      id: "product-2",
      catalogProductId: "catalog-2",
    });
    transactionMock.mockImplementation(async (callback) => callback(tx));

    const { PrismaUpdateWithdrawalRepository } =
      await import("./prisma-withdrawal-repository");
    const repository = new PrismaUpdateWithdrawalRepository();

    await repository.update("withdrawal-1", {
      userId: "user-1",
      products: [{ productId: "product-2", quantity: 3 }],
    });

    expect(adjustStockMock).toHaveBeenCalledTimes(2);
    expect(adjustStockMock).toHaveBeenNthCalledWith(
      1,
      "product-1",
      "branch-1",
      2,
      "withdrawal",
    );
    expect(adjustStockMock).toHaveBeenNthCalledWith(
      2,
      "catalog-2",
      "branch-1",
      -3,
      "withdrawal",
    );
  });

  it("adjusts only the quantity delta when quantity changes", async () => {
    withdrawalFindUniqueMock.mockResolvedValueOnce({
      id: "withdrawal-1",
      productId: "product-1",
      productCatalogId: "catalog-1",
      quantity: 2,
      branchId: "branch-1",
      status: "completed",
    });

    const tx = {
      withdrawal: {
        update: vi
          .fn()
          .mockResolvedValueOnce({
            id: "withdrawal-1",
            productId: "product-1",
            productCatalogId: "catalog-1",
            quantity: 2,
            userId: "user-1",
            reason: "Ajuste",
            notes: null,
            branchId: "branch-1",
            status: "completed",
            date: new Date("2026-04-25T00:00:00.000Z"),
            createdAt: new Date("2026-04-25T00:00:00.000Z"),
            user: { firstName: "Ana", lastName: "Perez" },
            deliveredByUser: null,
            branch: { id: "branch-1", name: "Central" },
            product: { name: "Test Product", code: "T-01", unit: "unid." },
          })
          .mockResolvedValueOnce({ id: "withdrawal-1" }),
      },
      product: {
        findUnique: vi.fn(),
      },
    };

    transactionMock.mockImplementation(async (callback) => callback(tx));

    const { PrismaUpdateWithdrawalRepository } =
      await import("./prisma-withdrawal-repository");
    const repository = new PrismaUpdateWithdrawalRepository();

    await repository.update("withdrawal-1", {
      userId: "user-1",
      products: [{ productId: "product-1", quantity: 5 }],
    });

    expect(adjustStockMock).toHaveBeenCalledTimes(1);
    expect(adjustStockMock).toHaveBeenCalledWith(
      "product-1",
      "branch-1",
      -3,
      "withdrawal",
    );
  });
});

describe("nombre congelado del retiro", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("expone el nombre congelado aunque el producto haya sido renombrado", async () => {
    withdrawalFindManyMock.mockResolvedValueOnce([
      {
        id: "withdrawal-1",
        date: new Date("2026-04-25T00:00:00.000Z"),
        productId: "product-1",
        productName: "Nombre Al Momento Del Retiro",
        quantity: 2,
        reason: "Ajuste",
        notes: null,
        userId: "user-1",
        deliveredByUserId: null,
        branchId: "branch-1",
        status: "completed",
        createdAt: new Date("2026-04-25T00:00:00.000Z"),
        productCatalogId: "catalog-1",
        product: { name: "Nombre Renombrado", code: "T-01", unit: "unid." },
        branch: { id: "branch-1", name: "Central" },
        user: { firstName: "Ana", lastName: "Perez" },
        deliveredByUser: null,
      },
    ]);
    withdrawalCountMock.mockResolvedValueOnce(1);

    const { PrismaWithdrawalQueryRepository } =
      await import("./prisma-withdrawal-repository");
    const result = await new PrismaWithdrawalQueryRepository().list({});

    expect(result.data[0].productName).toBe("Nombre Al Momento Del Retiro");
  });

  it("cae al nombre vigente cuando el retiro no tiene snapshot", async () => {
    withdrawalFindManyMock.mockResolvedValueOnce([
      {
        id: "withdrawal-1",
        date: new Date("2026-04-25T00:00:00.000Z"),
        productId: "product-1",
        productName: null,
        quantity: 2,
        reason: "Ajuste",
        notes: null,
        userId: "user-1",
        deliveredByUserId: null,
        branchId: "branch-1",
        status: "completed",
        createdAt: new Date("2026-04-25T00:00:00.000Z"),
        productCatalogId: "catalog-1",
        product: { name: "Nombre Del Producto", code: "T-01", unit: "unid." },
        branch: { id: "branch-1", name: "Central" },
        user: { firstName: "Ana", lastName: "Perez" },
        deliveredByUser: null,
      },
    ]);
    withdrawalCountMock.mockResolvedValueOnce(1);

    const { PrismaWithdrawalQueryRepository } =
      await import("./prisma-withdrawal-repository");
    const result = await new PrismaWithdrawalQueryRepository().list({});

    expect(result.data[0].productName).toBe("Nombre Del Producto");
  });

  it("congela el nombre del catalogo al crear el retiro", async () => {
    productFindUniqueMock.mockResolvedValue({
      id: "product-1",
      catalogProductId: "catalog-1",
      name: "Nombre Legacy",
      catalogProduct: { name: "Nombre Del Catalogo" },
    });
    userFindUniqueMock.mockResolvedValue({ id: "user-1", status: "active" });
    vehiculoFindFirstMock.mockResolvedValue(null);

    const withdrawalCreateMock = vi.fn().mockResolvedValue({
      id: "withdrawal-1",
      productId: "product-1",
      productCatalogId: "catalog-1",
      productName: "Nombre Del Catalogo",
      quantity: 2,
      userId: "user-1",
      reason: "Ajuste",
      notes: null,
      branchId: "branch-1",
      status: "completed",
      date: new Date("2026-04-25T00:00:00.000Z"),
      createdAt: new Date("2026-04-25T00:00:00.000Z"),
      user: { firstName: "Ana", lastName: "Perez" },
      branch: { name: "Central" },
      product: { name: "Nombre Renombrado", code: "T-01", unit: "unid." },
    });

    const tx = {
      product: {
        findUnique: vi.fn().mockResolvedValue({
          catalogProductId: "catalog-1",
          name: "Nombre Legacy",
          catalogProduct: { name: "Nombre Del Catalogo" },
        }),
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockResolvedValue({ id: "product-1" }),
        findMany: vi.fn().mockResolvedValue([]),
      },
      withdrawal: { create: withdrawalCreateMock },
      productCatalog: {
        findUnique: vi.fn().mockResolvedValue({ id: "catalog-1" }),
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockResolvedValue({ id: "catalog-1" }),
        create: vi.fn().mockResolvedValue({ id: "catalog-1" }),
      },
      productBranchInventory: {
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn().mockResolvedValue({}),
        create: vi.fn().mockResolvedValue({}),
      },
      vehiculo: { findFirst: vi.fn().mockResolvedValue(null) },
      branch: { findUnique: vi.fn().mockResolvedValue(null) },
    };

    transactionMock.mockImplementation(async (callback) => callback(tx));

    const { PrismaCreateWithdrawalRepository } =
      await import("./prisma-withdrawal-repository");

    await new PrismaCreateWithdrawalRepository().create({
      products: [{ productId: "product-1", quantity: 2 }],
      userId: "user-1",
      reason: "Ajuste",
      branchId: "branch-1",
      status: "completed",
    });

    expect(withdrawalCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          productName: "Nombre Del Catalogo",
        }),
      }),
    );
  });
});
