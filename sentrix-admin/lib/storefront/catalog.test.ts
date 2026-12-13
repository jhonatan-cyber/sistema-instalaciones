import { describe, expect, it } from "vitest";
import {
  buildStorefrontCatalogProductWhere,
  buildStorefrontProductWhere,
  groupStorefrontCategoriesWithCount,
  mapStorefrontCatalogProducts,
  mapStorefrontProducts,
  parsePositiveInteger,
  resolveStorefrontImageUrl,
} from "./catalog";
import type {
  StorefrontCatalogProductSource,
  StorefrontCategoryWithProductCountSource,
  StorefrontProductSource,
} from "./catalog";

const createdAt = new Date("2026-12-01T10:00:00.000Z");

function legacyProduct(
  overrides: Partial<Record<string, unknown>> = {},
): StorefrontProductSource {
  return {
    id: "product-1",
    code: "CAM-1",
    name: "Cámara HD",
    description: null,
    model: "S-100",
    salePrice: 100,
    stock: 2,
    minimumStock: 1,
    unit: "unidad",
    active: true,
    categoryId: "category-1",
    category: {
      id: "category-1",
      name: "CCTV",
      icon: null,
      description: null,
      active: true,
    },
    photo: null,
    photos: [],
    createdAt,
    ...overrides,
  } as unknown as StorefrontProductSource;
}

describe("storefront catalog queries and mappers", () => {
  it("clamps pagination values and searches active product fields", () => {
    expect(parsePositiveInteger("0", 24, { min: 1, max: 100 })).toBe(1);
    expect(parsePositiveInteger("250", 24, { min: 1, max: 100 })).toBe(100);
    expect(parsePositiveInteger("invalid", 24)).toBe(24);

    const where = buildStorefrontProductWhere({ search: " camera " });
    expect(where).toMatchObject({
      active: true,
      category: { is: { active: true } },
    });
    expect(where.OR).toEqual(
      expect.arrayContaining([
        { name: { contains: "camera", mode: "insensitive" } },
        { code: { contains: "camera", mode: "insensitive" } },
      ]),
    );
    expect(buildStorefrontCatalogProductWhere()).toMatchObject({
      active: true,
      inventories: { some: { status: "active" } },
    });
  });

  it("normalizes image paths and merges legacy products without losing stock", () => {
    expect(resolveStorefrontImageUrl("camera.jpg", "https://store.test")).toBe(
      "https://store.test/camera.jpg",
    );
    expect(
      resolveStorefrontImageUrl("/products/camera.jpg", "https://store.test"),
    ).toBe("https://store.test/img/products/camera.jpg");

    const products = mapStorefrontProducts(
      [
        legacyProduct({ stock: 2, minimumStock: 1 }),
        legacyProduct({
          id: "product-2",
          code: "cam-1",
          stock: 3,
          minimumStock: 4,
          photo: "/products/camera.jpg",
          photos: ["rear.jpg"],
        }),
      ],
      "https://store.test",
    );

    expect(products).toHaveLength(1);
    expect(products[0]).toMatchObject({
      id: "product-2",
      stock: 5,
      minimumStock: 4,
      inStock: true,
      lowStock: false,
      imageUrl: "https://store.test/img/products/camera.jpg",
      images: [
        "https://store.test/img/products/camera.jpg",
        "https://store.test/rear.jpg",
      ],
    });
  });

  it("aggregates active catalog inventories and canonical category counts", () => {
    const catalogProduct = {
      id: "catalog-1",
      code: "CAT-1",
      name: "Cámara IP",
      description: null,
      salePrice: 200,
      originalPrice: null,
      discountPercent: null,
      onSale: false,
      saleEndDate: null,
      stock: 0,
      minimumStock: 1,
      unit: "unidad",
      active: true,
      categoryId: "category-1",
      category: { id: "category-1", name: "CCTV", active: true },
      brand: { id: "brand-1", name: "Sentrix", logo: null },
      brandId: "brand-1",
      photo: null,
      photos: [],
      model: "IP-1",
      nextArrivalDate: null,
      inventories: [
        {
          id: "inventory-1",
          productCatalogId: "catalog-1",
          branchId: "branch-1",
          stock: 2,
          status: "active",
          createdAt,
          updatedAt: createdAt,
        },
        {
          id: "inventory-2",
          productCatalogId: "catalog-1",
          branchId: "branch-2",
          stock: 9,
          status: "inactive",
          createdAt,
          updatedAt: createdAt,
        },
      ],
      createdAt,
    } as unknown as StorefrontCatalogProductSource;

    expect(
      mapStorefrontCatalogProducts([catalogProduct], "https://store.test")[0],
    ).toMatchObject({
      id: "catalog-1",
      stock: 2,
      brand: "Sentrix",
      inStock: true,
    });

    const categories = [
      {
        id: "category-1",
        name: "CCTV",
        icon: null,
        description: null,
        active: true,
        _count: { productCatalogs: 2 },
      },
      {
        id: "category-2",
        name: "CCTV",
        icon: "camera",
        description: "Security products",
        active: true,
        _count: { productCatalogs: 3 },
      },
    ] as StorefrontCategoryWithProductCountSource[];

    expect(groupStorefrontCategoriesWithCount(categories)).toMatchObject([
      { productCount: 5, icon: "camera", description: "Security products" },
    ]);
  });
});
