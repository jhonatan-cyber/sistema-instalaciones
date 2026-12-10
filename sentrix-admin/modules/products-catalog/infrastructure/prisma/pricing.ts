/**
 * Pricing Repository - Infrastructure layer
 * Migrated from lib/products/pricing.ts
 */

import { prisma } from "@/lib/prisma";

export type ResolvedProductPricing = {
  name: string;
  purchasePrice: number;
  salePrice: number;
  stock: number;
};

export type TransactionProductRef = {
  productId?: string | null;
  productCatalogId?: string | null;
};

export type TransactionItemRef = TransactionProductRef & {
  /** Snapshot de costo unitario congelado al momento de la venta. */
  unitCost?: unknown;
  /** Snapshot del nombre congelado al momento de la venta. */
  productName?: string | null;
};

/**
 * Nombre de la linea de venta.
 *
 * Prefiere el snapshot congelado en `sale_items.product_name` para que
 * renombrar el producto no reescriba los reportes ni el detalle de ventas ya
 * realizadas. Solo si la linea no lo tiene cae al nombre vigente.
 */
export function resolveItemName(
  ref: TransactionItemRef,
  catalogPricingMap: Map<string, ResolvedProductPricing>,
  legacyPricingMap: Map<string, ResolvedProductPricing>,
): string | null {
  const snapshot = ref.productName;
  if (typeof snapshot === "string" && snapshot.trim().length > 0) {
    return snapshot;
  }

  return (
    resolveTransactionPricing(ref, catalogPricingMap, legacyPricingMap)?.name ??
    null
  );
}

export async function getProductPricingMap(productIds: string[]) {
  const uniqueProductIds = [...new Set(productIds.filter(Boolean))];

  if (uniqueProductIds.length === 0) {
    return new Map<string, ResolvedProductPricing>();
  }

  const products = await prisma.product.findMany({
    where: {
      id: {
        in: uniqueProductIds,
      },
    },
    select: {
      id: true,
      name: true,
      stock: true,
      purchasePrice: true,
      salePrice: true,
      catalogProduct: {
        select: {
          name: true,
          purchasePrice: true,
          salePrice: true,
        },
      },
    },
  });

  return new Map(
    products.map((product) => [
      product.id,
      {
        name: product.catalogProduct?.name ?? product.name,
        purchasePrice: Number(
          product.catalogProduct?.purchasePrice ?? product.purchasePrice,
        ),
        salePrice: Number(
          product.catalogProduct?.salePrice ?? product.salePrice,
        ),
        stock: product.stock,
      },
    ]),
  );
}

export async function getCatalogPricingMap(productCatalogIds: string[]) {
  const uniqueCatalogIds = [...new Set(productCatalogIds.filter(Boolean))];

  if (uniqueCatalogIds.length === 0) {
    return new Map<string, ResolvedProductPricing>();
  }

  const [catalogs, inventory] = await Promise.all([
    prisma.productCatalog.findMany({
      where: {
        id: {
          in: uniqueCatalogIds,
        },
      },
      select: {
        id: true,
        name: true,
        purchasePrice: true,
        salePrice: true,
      },
    }),
    prisma.productBranchInventory.groupBy({
      by: ["productCatalogId"],
      where: {
        productCatalogId: {
          in: uniqueCatalogIds,
        },
      },
      _sum: {
        stock: true,
      },
    }),
  ]);

  const stockByCatalogId = new Map(
    inventory.map((entry) => [entry.productCatalogId, entry._sum.stock || 0]),
  );

  return new Map(
    catalogs.map((catalog) => [
      catalog.id,
      {
        name: catalog.name,
        purchasePrice: Number(catalog.purchasePrice),
        salePrice: Number(catalog.salePrice),
        stock: stockByCatalogId.get(catalog.id) || 0,
      },
    ]),
  );
}

/**
 * Costo unitario de una linea de venta.
 *
 * Prefiere el snapshot congelado en `sale_items.unit_cost` al momento de la
 * venta. Solo si la linea no lo tiene (ventas anteriores a la migracion) cae
 * al precio de compra vigente, que es la mejor aproximacion disponible.
 */
export function resolveItemUnitCost(
  ref: TransactionItemRef,
  catalogPricingMap: Map<string, ResolvedProductPricing>,
  legacyPricingMap: Map<string, ResolvedProductPricing>,
): number {
  const snapshot = toCostNumber(ref.unitCost);
  if (snapshot !== null) {
    return snapshot;
  }

  return Number(
    resolveTransactionPricing(ref, catalogPricingMap, legacyPricingMap)
      ?.purchasePrice || 0,
  );
}

function toCostNumber(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function resolveTransactionPricing(
  ref: TransactionProductRef,
  catalogPricingMap: Map<string, ResolvedProductPricing>,
  legacyPricingMap: Map<string, ResolvedProductPricing>,
) {
  if (ref.productCatalogId) {
    const catalogPricing = catalogPricingMap.get(ref.productCatalogId);
    if (catalogPricing) {
      return catalogPricing;
    }
  }

  if (ref.productId) {
    return legacyPricingMap.get(ref.productId);
  }

  return undefined;
}
