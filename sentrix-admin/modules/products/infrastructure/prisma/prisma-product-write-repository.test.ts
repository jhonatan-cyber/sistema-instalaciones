import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  prismaMock,
  transactionClient,
  upsertCatalogFromProductMock,
  createCatalogProductWithBranchCoverageMock,
  syncCatalogBranchInventoryMock,
  syncCatalogStateFromLegacyMock,
  normalizeProductPhotosMock,
  serializeAdminProductMock,
  triggerInventoryUpdateMock,
} = vi.hoisted(() => {
  const transactionClient = {
    activityLog: { create: vi.fn() },
    product: {
      findMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  return {
    prismaMock: {
      productCatalog: { findFirst: vi.fn() },
      branch: { findMany: vi.fn() },
      product: { findUnique: vi.fn() },
      $transaction: vi.fn(),
    },
    transactionClient,
    upsertCatalogFromProductMock: vi.fn(),
    createCatalogProductWithBranchCoverageMock: vi.fn(),
    syncCatalogBranchInventoryMock: vi.fn(),
    syncCatalogStateFromLegacyMock: vi.fn(),
    normalizeProductPhotosMock: vi.fn(),
    serializeAdminProductMock: vi.fn(),
    triggerInventoryUpdateMock: vi.fn(),
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock(
  "@/modules/products-catalog/infrastructure/mappers/ProductMapper",
  () => ({
    buildAdminProductWhere: vi.fn(),
    serializeAdminProduct: serializeAdminProductMock,
    serializeGroupedAdminProducts: vi.fn(),
  }),
);
vi.mock(
  "@/modules/products-catalog/domain/services/CatalogSyncService",
  () => ({
    normalizeProductPhotos: normalizeProductPhotosMock,
  }),
);
vi.mock(
  "@/modules/products-catalog/infrastructure/prisma/catalog-sync",
  () => ({
    upsertCatalogFromProduct: upsertCatalogFromProductMock,
    syncCatalogBranchInventory: syncCatalogBranchInventoryMock,
    syncCatalogStateFromLegacy: syncCatalogStateFromLegacyMock,
  }),
);
vi.mock(
  "@/modules/products-catalog/infrastructure/prisma/create-product",
  () => ({
    createCatalogProductWithBranchCoverage:
      createCatalogProductWithBranchCoverageMock,
  }),
);
vi.mock(
  "@/modules/products-catalog/infrastructure/realtime/PusherInventoryPublisher",
  () => ({
    triggerInventoryUpdate: triggerInventoryUpdateMock,
  }),
);

import {
  PrismaCreateProductRepository,
  PrismaUpdateProductRepository,
} from "./prisma-product-repository";

describe("PrismaCreateProductRepository", () => {
  const createdProduct = {
    id: "product-1",
    name: "Camera",
    code: "CAM-1",
    catalogProductId: "catalog-1",
  };
  const currentProduct = {
    ...createdProduct,
    categoryId: "category-1",
    parentId: null,
    purchasePrice: 80,
    salePrice: 120,
    stock: 5,
    minimumStock: 1,
    unit: "unidad",
    supplierId: null,
    active: true,
    brandText: null,
    brandId: null,
    model: null,
    nextArrivalDate: null,
    description: null,
    photo: null,
    photos: [],
    branchId: "branch-a",
  };
  const productResponse = { ...createdProduct, salePrice: 120 };

  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.productCatalog.findFirst.mockResolvedValue(null);
    prismaMock.product.findUnique.mockResolvedValue(currentProduct);
    prismaMock.branch.findMany.mockResolvedValue([
      { id: "branch-a" },
      { id: "branch-b" },
    ]);
    prismaMock.$transaction.mockImplementation((callback) =>
      callback(transactionClient),
    );
    normalizeProductPhotosMock.mockReturnValue({
      photo: "normalized.jpg",
      photos: ["normalized.jpg"],
    });
    upsertCatalogFromProductMock.mockResolvedValue({ id: "catalog-1" });
    createCatalogProductWithBranchCoverageMock.mockResolvedValue(
      createdProduct,
    );
    serializeAdminProductMock.mockReturnValue(productResponse);
    triggerInventoryUpdateMock.mockResolvedValue(undefined);
    transactionClient.activityLog.create.mockResolvedValue(undefined);
    transactionClient.product.update.mockResolvedValue(currentProduct);
    transactionClient.product.updateMany.mockResolvedValue({ count: 1 });
    transactionClient.product.findMany.mockResolvedValue([
      { branchId: "branch-a" },
      { branchId: "branch-b" },
    ]);
    syncCatalogBranchInventoryMock.mockResolvedValue(undefined);
    syncCatalogStateFromLegacyMock.mockResolvedValue(undefined);
  });

  it("creates catalog and branch products in one transaction before publishing", async () => {
    const repository = new PrismaCreateProductRepository();

    await expect(
      repository.create({
        name: "Camera",
        code: "CAM-1",
        categoryId: "category-1",
        salePrice: 120,
        createdByUserId: "user-1",
      }),
    ).resolves.toEqual(productResponse);

    expect(prismaMock.$transaction).toHaveBeenCalledOnce();
    expect(upsertCatalogFromProductMock).toHaveBeenCalledWith(
      transactionClient,
      expect.objectContaining({ code: "CAM-1", name: "Camera", active: true }),
    );
    expect(createCatalogProductWithBranchCoverageMock).toHaveBeenCalledWith(
      transactionClient,
      expect.objectContaining({
        catalogProductId: "catalog-1",
        branchIds: ["branch-a", "branch-b"],
      }),
    );
    expect(transactionClient.activityLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        action: "PRODUCT_CREATED",
      }),
    });
    expect(
      triggerInventoryUpdateMock.mock.invocationCallOrder[0],
    ).toBeGreaterThan(prismaMock.$transaction.mock.invocationCallOrder[0]);
  });

  it("does not publish inventory changes if the transaction fails", async () => {
    const error = new Error("catalog write failed");
    createCatalogProductWithBranchCoverageMock.mockRejectedValue(error);
    const repository = new PrismaCreateProductRepository();

    await expect(
      repository.create({
        name: "Camera",
        code: "CAM-1",
        categoryId: "category-1",
        salePrice: 120,
      }),
    ).rejects.toBe(error);

    expect(triggerInventoryUpdateMock).not.toHaveBeenCalled();
  });

  it("keeps catalog, sibling branch, audit and inventory sync updates transactional", async () => {
    const repository = new PrismaUpdateProductRepository();

    await expect(
      repository.update("product-1", { name: "Camera Pro" }, "user-1"),
    ).resolves.toEqual(productResponse);

    expect(prismaMock.$transaction).toHaveBeenCalledOnce();
    expect(upsertCatalogFromProductMock).toHaveBeenCalledWith(
      transactionClient,
      expect.objectContaining({ name: "Camera Pro" }),
      "catalog-1",
    );
    expect(transactionClient.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "product-1" },
        data: expect.objectContaining({
          name: "Camera Pro",
          catalogProductId: "catalog-1",
        }),
      }),
    );
    expect(transactionClient.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { catalogProductId: "catalog-1", id: { not: "product-1" } },
      }),
    );
    expect(syncCatalogBranchInventoryMock).toHaveBeenCalledWith(
      transactionClient,
      "catalog-1",
      "branch-a",
    );
    expect(syncCatalogStateFromLegacyMock).toHaveBeenCalledWith(
      transactionClient,
      "catalog-1",
    );
    expect(transactionClient.activityLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        action: "PRODUCT_UPDATED",
      }),
    });
    expect(
      triggerInventoryUpdateMock.mock.invocationCallOrder[0],
    ).toBeGreaterThan(prismaMock.$transaction.mock.invocationCallOrder[0]);
  });
});
