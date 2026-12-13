import { beforeEach, describe, expect, it, vi } from "vitest";
import { InfrastructureAiRepository } from "./ai-repository";

const mocks = vi.hoisted(() => ({
  completionCreate: vi.fn(),
  productCatalogCount: vi.fn(),
  productCatalogFindMany: vi.fn(),
  categoryFindMany: vi.fn(),
  categoryCount: vi.fn(),
  categoryDelete: vi.fn(),
  categoryUpdate: vi.fn(),
  productCount: vi.fn(),
  productUpdateMany: vi.fn(),
  productCatalogUpdate: vi.fn(),
  brandFindMany: vi.fn(),
  brandUpsert: vi.fn(),
  transaction: vi.fn(),
  importProductImages: vi.fn(),
  importBrandImages: vi.fn(),
}));

vi.mock("openai", () => ({
  default: class MockOpenAI {
    chat = { completions: { create: mocks.completionCreate } };
  },
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    productCatalog: {
      count: mocks.productCatalogCount,
      findMany: mocks.productCatalogFindMany,
      update: mocks.productCatalogUpdate,
    },
    category: {
      findMany: mocks.categoryFindMany,
      count: mocks.categoryCount,
      delete: mocks.categoryDelete,
      update: mocks.categoryUpdate,
    },
    product: { count: mocks.productCount, updateMany: mocks.productUpdateMany },
    brand: { findMany: mocks.brandFindMany, upsert: mocks.brandUpsert },
    $transaction: mocks.transaction,
  },
}));

vi.mock("@/lib/server/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn() },
}));

vi.mock(
  "@/modules/products-catalog/infrastructure/deduplication/DeduplicationService",
  () => ({
    previewDuplicateProductCatalogs: vi.fn().mockResolvedValue([]),
    consolidateDuplicateProductCatalogs: vi
      .fn()
      .mockResolvedValue({ mergedCatalogs: 0 }),
  }),
);

vi.mock(
  "@/modules/categories/infrastructure/services/CategoryCanonicalizationService",
  () => ({
    consolidateDuplicateParentCategories: vi.fn().mockResolvedValue({
      mergedParents: 0,
      mergedSubcategories: 0,
    }),
    ensureCanonicalSubcategory: vi.fn(),
    resolveCanonicalParentCategory: vi.fn().mockResolvedValue({
      id: "parent-1",
      name: "Cámaras",
      description: null,
    }),
  }),
);

vi.mock("@/modules/categories/domain/services/CategoryDomainService", () => ({
  normalizeCategoryDescription: vi.fn((description: string) => description),
  shouldUpdateCategoryDescription: vi.fn(() => false),
}));

vi.mock(
  "@/modules/ai/infrastructure/services/ProductImageImportService",
  () => ({
    importProductImages: mocks.importProductImages,
  }),
);

vi.mock("@/modules/ai/infrastructure/services/BrandImageImportService", () => ({
  importBrandImages: mocks.importBrandImages,
}));

describe("InfrastructureAiRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.completionCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content:
              "- VIDEO: adapta la señal\n- CONEXIÓN: transmite por UTP\n- USO: integra CCTV",
          },
        },
      ],
    });
    mocks.productCatalogCount.mockResolvedValue(1);
    mocks.productCatalogFindMany.mockResolvedValue([]);
    mocks.categoryFindMany.mockResolvedValue([]);
    mocks.categoryCount.mockResolvedValue(0);
    mocks.categoryDelete.mockResolvedValue(undefined);
    mocks.categoryUpdate.mockResolvedValue(undefined);
    mocks.productCount.mockResolvedValue(0);
    mocks.productUpdateMany.mockResolvedValue({ count: 1 });
    mocks.productCatalogUpdate.mockResolvedValue({ id: "catalog-1" });
    mocks.brandFindMany.mockResolvedValue([]);
    mocks.brandUpsert.mockResolvedValue({ id: "brand-1" });
    mocks.transaction.mockImplementation((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    );
    mocks.importProductImages.mockResolvedValue({ imported: [], skipped: [] });
    mocks.importBrandImages.mockResolvedValue({ imported: [], skipped: [] });
  });

  it("returns normalized technical features from the provider response", async () => {
    const result =
      await new InfrastructureAiRepository().suggestProductFeatures({
        name: "Balun de video",
        brandName: "Sentrix",
        categoryName: "CCTV",
      });

    expect(result.features).toEqual([
      "VIDEO: ADAPTA LA SEÑAL",
      "CONEXIÓN: TRANSMITE POR UTP",
      "USO: INTEGRA CCTV",
    ]);
    expect(mocks.completionCreate).toHaveBeenCalledOnce();
  });

  it("rejects an empty feature response with a domain error", async () => {
    mocks.completionCreate.mockResolvedValue({
      choices: [{ message: { content: "  " } }],
    });

    await expect(
      new InfrastructureAiRepository().suggestProductFeatures({
        name: "Balun",
      }),
    ).rejects.toThrow("El proveedor de IA no devolvió características");
  });

  it("reports when no product catalogs are available for classification", async () => {
    await expect(
      new InfrastructureAiRepository().classifyProducts({
        catalogIds: ["catalog-1"],
        forceReclassify: true,
      }),
    ).rejects.toThrow("No hay productos para clasificar");
    expect(mocks.completionCreate).not.toHaveBeenCalled();
  });

  it("applies a classification through the transaction and runs cleanup", async () => {
    const result = await new InfrastructureAiRepository().applyClassifications({
      classifications: [
        {
          productId: "catalog-1",
          categoryId: "parent-1",
          categoryName: "Cámaras",
          categoryDescription: null,
          subcategoryId: null,
          subcategoryName: null,
          isNewSubcategory: false,
          brandId: null,
          brandName: null,
          isNewBrand: false,
          confidence: 0.95,
          reason: "Producto de seguridad",
          productName: "Cámara HD",
          currentCategory: null,
          currentSubcategory: null,
          currentBrand: null,
        },
      ],
    });

    expect(mocks.transaction).toHaveBeenCalledOnce();
    expect(mocks.transaction.mock.calls[0][0]).toHaveLength(2);
    expect(result).toMatchObject({ applied: 1, errors: 0, total: 1 });
  });

  it("preserves limits and input contracts for product and brand image imports", async () => {
    const repository = new InfrastructureAiRepository();
    await repository.importProductImages({
      productName: "Cámara HD",
      productCatalogId: "catalog-1",
      candidates: [{ imageUrl: "https://example.test/camera.jpg" }],
    });
    await repository.importBrandImages({
      brandName: "Sentrix",
      candidates: [{ imageUrl: "https://example.test/logo.png" }],
    });

    expect(mocks.importProductImages).toHaveBeenCalledWith(
      expect.objectContaining({ productCatalogId: "catalog-1", limit: 1 }),
    );
    expect(mocks.importBrandImages).toHaveBeenCalledWith(
      expect.objectContaining({ brandName: "Sentrix", limit: 1 }),
    );
  });
});
