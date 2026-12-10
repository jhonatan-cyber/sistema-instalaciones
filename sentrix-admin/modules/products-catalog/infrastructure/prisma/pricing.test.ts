import { describe, expect, it, vi } from "vitest";

// `pricing.ts` usa el cliente global de Prisma solo para las consultas de
// catalogos; aqui solo probamos la resolucion pura de costos.
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { resolveItemName, resolveItemUnitCost } from "./pricing";

type Pricing = {
  name: string;
  purchasePrice: number;
  salePrice: number;
  stock: number;
};

function pricingMap(entries: Record<string, number>) {
  return new Map<string, Pricing>(
    Object.entries(entries).map(([id, purchasePrice]) => [
      id,
      { name: id, purchasePrice, salePrice: purchasePrice * 2, stock: 0 },
    ]),
  );
}

describe("resolveItemUnitCost", () => {
  it("usa el costo congelado de la linea aunque el precio de compra haya cambiado", () => {
    const cost = resolveItemUnitCost(
      { productId: "product-1", productCatalogId: null, unitCost: 15 },
      new Map<string, Pricing>(),
      pricingMap({ "product-1": 99 }),
    );

    expect(cost).toBe(15);
  });

  it("prefiere el costo del catalogo sobre el del producto legacy", () => {
    const catalog = new Map<string, Pricing>([
      [
        "catalog-1",
        { name: "Camara", purchasePrice: 120, salePrice: 200, stock: 0 },
      ],
    ]);

    expect(
      resolveItemUnitCost(
        { productId: "product-1", productCatalogId: "catalog-1" },
        catalog,
        pricingMap({ "product-1": 50 }),
      ),
    ).toBe(120);
  });

  it("cae al precio vigente cuando la linea no tiene snapshot (ventas previas a la migracion)", () => {
    expect(
      resolveItemUnitCost(
        { productId: "product-1", productCatalogId: null, unitCost: null },
        new Map<string, Pricing>(),
        pricingMap({ "product-1": 42 }),
      ),
    ).toBe(42);
  });

  it("acepta snapshots decimales de Prisma", () => {
    expect(
      resolveItemUnitCost(
        { productId: "product-1", productCatalogId: null, unitCost: "18.75" },
        new Map<string, Pricing>(),
        pricingMap({ "product-1": 99 }),
      ),
    ).toBe(18.75);
  });

  it("ignora snapshots corruptos y usa el precio vigente", () => {
    const catalog = new Map<string, Pricing>();

    for (const unitCost of [Number.NaN, -1, "no-numero"]) {
      expect(
        resolveItemUnitCost(
          { productId: "product-1", productCatalogId: null, unitCost },
          catalog,
          pricingMap({ "product-1": 30 }),
        ),
      ).toBe(30);
    }
  });

  it("devuelve 0 cuando no hay snapshot ni producto resoluble", () => {
    expect(
      resolveItemUnitCost(
        { productId: "product-fantasma", productCatalogId: null },
        new Map<string, Pricing>(),
        pricingMap({}),
      ),
    ).toBe(0);
  });
});

describe("resolveItemName", () => {
  function namedMap(entries: Record<string, string>) {
    return new Map<string, Pricing>(
      Object.entries(entries).map(([id, name]) => [
        id,
        { name, purchasePrice: 0, salePrice: 0, stock: 0 },
      ]),
    );
  }

  it("usa el nombre congelado aunque el producto haya sido renombrado", () => {
    expect(
      resolveItemName(
        {
          productId: "product-1",
          productCatalogId: null,
          productName: "Cámara HD 1080p",
        },
        new Map<string, Pricing>(),
        namedMap({ "product-1": "Cámara HD 4K" }),
      ),
    ).toBe("Cámara HD 1080p");
  });

  it("prefiere el snapshot sobre el nombre vigente del catalogo", () => {
    expect(
      resolveItemName(
        {
          productId: "product-1",
          productCatalogId: "catalog-1",
          productName: "Nombre Antiguo",
        },
        namedMap({ "catalog-1": "Nombre Nuevo" }),
        namedMap({ "product-1": "Otro" }),
      ),
    ).toBe("Nombre Antiguo");
  });

  it("cae al nombre vigente cuando la linea no tiene snapshot", () => {
    expect(
      resolveItemName(
        { productId: "product-1", productCatalogId: null, productName: null },
        new Map<string, Pricing>(),
        namedMap({ "product-1": "Cámara HD" }),
      ),
    ).toBe("Cámara HD");
  });

  it("ignora snapshots vacios y devuelve null si no hay nada resoluble", () => {
    expect(
      resolveItemName(
        { productId: "product-1", productCatalogId: null, productName: "   " },
        new Map<string, Pricing>(),
        namedMap({ "product-1": "Cámara HD" }),
      ),
    ).toBe("Cámara HD");

    expect(
      resolveItemName(
        { productId: "product-fantasma", productCatalogId: null },
        new Map<string, Pricing>(),
        namedMap({}),
      ),
    ).toBeNull();
  });
});
