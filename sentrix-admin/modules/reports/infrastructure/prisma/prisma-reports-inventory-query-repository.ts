import type { PrismaClient } from "@prisma/client";
import {
  getInventorySummaryByEntry,
  getNormalizedInventoryEntries,
} from "@/modules/products-catalog/infrastructure/prisma/inventory-metrics";
import type {
  ReportsInventoryFilters,
  ReportsInventoryQueryRepository,
} from "../../application/ports/reports-inventory-query-repository";

type SaleLineForRotation = {
  productId: string;
  quantity: number;
  subtotal: unknown;
  unitCost?: unknown;
  productName?: string | null;
};

type RotatedProduct = {
  productId: string;
  quantity: number;
  revenue: number;
  /** Costo ya congelado, cubriendo `snapshottedQty` unidades. */
  snapshotCost: number;
  snapshottedQty: number;
  /** Nombre congelado de la linea, si existe. */
  snapshotName: string | null;
};

/**
 * Agrega lineas de venta por producto preservando el costo congelado en
 * `sale_items.unit_cost`. `groupBy` no puede seleccionar campos no agregados,
 * asi que agrupar en SQL perderia el snapshot y la utilidad historica volveria
 * a depender del precio de compra vigente.
 */
function aggregateSaleItemsByProduct(
  items: SaleLineForRotation[],
): RotatedProduct[] {
  const grouped = new Map<string, RotatedProduct>();

  for (const item of items) {
    const current = grouped.get(item.productId) ?? {
      productId: item.productId,
      quantity: 0,
      revenue: 0,
      snapshotCost: 0,
      snapshottedQty: 0,
      snapshotName: null,
    };

    const unitCost = toFrozenUnitCost(item.unitCost);
    current.quantity += item.quantity;
    current.revenue += Number(item.subtotal || 0);
    if (unitCost !== null) {
      current.snapshotCost += unitCost * item.quantity;
      current.snapshottedQty += item.quantity;
    }
    if (
      current.snapshotName === null &&
      typeof item.productName === "string" &&
      item.productName.trim().length > 0
    ) {
      current.snapshotName = item.productName;
    }
    grouped.set(item.productId, current);
  }

  return Array.from(grouped.values()).sort(
    (left, right) => right.quantity - left.quantity,
  );
}

function toFrozenUnitCost(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/**
 * Costo de la rotacion: usa el costo congelado de las lineas que lo tienen y
 * solo cae al precio vigente para las queTodavia no lo tienen (ventas previas
 * a la migracion de `unit_cost`).
 */
function resolveRotationCost(
  item: RotatedProduct,
  currentPurchasePrice: number,
): number {
  return (
    item.snapshotCost +
    (item.quantity - item.snapshottedQty) * currentPurchasePrice
  );
}

export class PrismaReportsInventoryQueryRepository implements ReportsInventoryQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getReport(filters: ReportsInventoryFilters) {
    const entries = await getNormalizedInventoryEntries(
      {
        branchId: filters.branchId,
        categoryId: filters.categoryId,
      },
      this.prisma,
    );

    const summary = getInventorySummaryByEntry(entries);

    const categoryMap = new Map<
      string,
      { count: number; value: number; saleValue: number }
    >();
    for (const entry of entries) {
      const category = entry.productCatalog.category.name || "Sin categoria";
      const current = categoryMap.get(category) || {
        count: 0,
        value: 0,
        saleValue: 0,
      };
      categoryMap.set(category, {
        count: current.count + 1,
        value:
          current.value +
          entry.stock * Number(entry.productCatalog.purchasePrice),
        saleValue:
          current.saleValue +
          entry.stock * Number(entry.productCatalog.salePrice),
      });
    }

    const branchMap = new Map<string, { count: number; value: number }>();
    for (const entry of entries) {
      const branch = entry.branch?.name || "Sin sucursal";
      const current = branchMap.get(branch) || { count: 0, value: 0 };
      branchMap.set(branch, {
        count: current.count + 1,
        value:
          current.value +
          entry.stock * Number(entry.productCatalog.purchasePrice),
      });
    }

    const since90 = new Date();
    since90.setDate(since90.getDate() - 90);

    // Previous 90-day window for comparison
    const prevSince90 = new Date(since90);
    prevSince90.setDate(prevSince90.getDate() - 90);
    const prevUntil90 = new Date(since90);

    const saleWhere = {
      status: "completada" as const,
      date: { gte: since90 },
      ...(filters.branchId && filters.branchId !== "all"
        ? { branchId: filters.branchId }
        : {}),
    };

    const prevSaleWhere = {
      status: "completada" as const,
      date: { gte: prevSince90, lt: prevUntil90 },
      ...(filters.branchId && filters.branchId !== "all"
        ? { branchId: filters.branchId }
        : {}),
    };

    const salesItems = aggregateSaleItemsByProduct(
      await this.prisma.saleItem.findMany({
        where: { sale: saleWhere },
        select: {
          productId: true,
          quantity: true,
          subtotal: true,
          unitCost: true,
          productName: true,
        },
      }),
    );

    const prevSalesItems = filters.compare
      ? aggregateSaleItemsByProduct(
          await this.prisma.saleItem.findMany({
            where: { sale: prevSaleWhere },
            select: {
              productId: true,
              quantity: true,
              subtotal: true,
              unitCost: true,
              productName: true,
            },
          }),
        )
      : [];

    const saleProductIds = salesItems.map((item) => item.productId);
    const saleProducts = saleProductIds.length
      ? await this.prisma.product.findMany({
          where: {
            id: {
              in: saleProductIds,
            },
          },
          select: {
            id: true,
            code: true,
            name: true,
            purchasePrice: true,
            catalogProductId: true,
            branchId: true,
            category: {
              select: {
                name: true,
              },
            },
            branch: {
              select: {
                name: true,
              },
            },
          },
        })
      : [];

    const saleProductMap = new Map(
      saleProducts.map((product) => [product.id, product]),
    );
    const inventoryByCatalogBranch = new Map<string, number>();
    for (const entry of entries) {
      const key = `${entry.productCatalog.id}:${entry.branchId ?? "null"}`;
      inventoryByCatalogBranch.set(key, entry.stock);
    }

    const rotation = salesItems
      .map((item) => {
        const product = saleProductMap.get(item.productId);
        if (!product) {
          return null;
        }

        const soldQty = item.quantity;
        const revenue = item.revenue;
        const cost = resolveRotationCost(item, Number(product.purchasePrice));
        const stock =
          inventoryByCatalogBranch.get(
            `${product.catalogProductId ?? "legacy"}:${product.branchId ?? "null"}`,
          ) ?? 0;

        const avgSalePrice = soldQty > 0 ? revenue / soldQty : 0;
        const marginPercent =
          avgSalePrice > 0
            ? ((avgSalePrice - Number(product.purchasePrice)) / avgSalePrice) *
              100
            : 0;

        return {
          name: item.snapshotName ?? product.name,
          code: product.code,
          category: product.category?.name || "-",
          branch: product.branch?.name || "-",
          stock,
          soldQty90d: soldQty,
          revenue90d: revenue,
          profit90d: revenue - cost,
          purchasePrice: Number(product.purchasePrice),
          salePrice: avgSalePrice,
          marginPercent: Math.round(marginPercent * 10) / 10,
        };
      })
      .filter((value): value is NonNullable<typeof value> => Boolean(value));

    // Build comparison for rotation metrics
    let comparison:
      | {
          totalSoldQty: number;
          totalRevenue: number;
          totalProfit: number;
        }
      | undefined;

    if (filters.compare && prevSalesItems.length > 0) {
      const prevSaleProductIds = prevSalesItems.map((item) => item.productId);
      const prevSaleProducts = prevSaleProductIds.length
        ? await this.prisma.product.findMany({
            where: { id: { in: prevSaleProductIds } },
            select: { id: true, purchasePrice: true },
          })
        : [];
      const prevPricingMap = new Map(
        prevSaleProducts.map((p) => [p.id, Number(p.purchasePrice)]),
      );

      let prevRevenue = 0;
      let prevCost = 0;
      let prevSoldQty = 0;
      for (const item of prevSalesItems) {
        prevRevenue += item.revenue;
        prevCost += resolveRotationCost(
          item,
          prevPricingMap.get(item.productId) || 0,
        );
        prevSoldQty += item.quantity;
      }

      comparison = {
        totalSoldQty: prevSoldQty,
        totalRevenue: prevRevenue,
        totalProfit: prevRevenue - prevCost,
      };
    }

    return {
      totalProducts: summary.totalProducts,
      totalValue: summary.totalValue,
      totalSaleValue: summary.totalSaleValue,
      potentialProfit: summary.potentialProfit,
      lowStockCount: summary.lowStockCount,
      outOfStockCount: summary.outOfStockCount,
      productsByCategory: Array.from(categoryMap.entries()).map(
        ([category, data]) => ({
          category,
          ...data,
        }),
      ),
      productsByBranch: Array.from(branchMap.entries()).map(
        ([branch, data]) => ({
          branch,
          ...data,
        }),
      ),
      lowStockProducts: summary.lowStockEntries.map((entry) => ({
        name: entry.productCatalog.name,
        code: entry.productCatalog.code || "-",
        category: entry.productCatalog.category.name || "-",
        branch: entry.branch?.name || "-",
        stock: entry.stock,
        minimumStock: entry.productCatalog.minimumStock,
        purchasePrice: Number(entry.productCatalog.purchasePrice),
        salePrice: Number(entry.productCatalog.salePrice),
      })),
      outOfStockProducts: summary.outOfStockEntries.map((entry) => ({
        name: entry.productCatalog.name,
        code: entry.productCatalog.code || "-",
        category: entry.productCatalog.category.name || "-",
        branch: entry.branch?.name || "-",
        minimumStock: entry.productCatalog.minimumStock,
        purchasePrice: Number(entry.productCatalog.purchasePrice),
        salePrice: Number(entry.productCatalog.salePrice),
      })),
      rotation,
      profitability: entries
        .map((entry) => {
          const purchasePrice = Number(entry.productCatalog.purchasePrice);
          const salePrice = Number(entry.productCatalog.salePrice);
          const marginPercent =
            salePrice > 0 ? ((salePrice - purchasePrice) / salePrice) * 100 : 0;
          const stockValue = entry.stock * purchasePrice;
          const potentialRevenue = entry.stock * salePrice;
          const potentialProfit = potentialRevenue - stockValue;

          return {
            name: entry.productCatalog.name,
            code: entry.productCatalog.code || "-",
            category: entry.productCatalog.category.name || "-",
            branch: entry.branch?.name || "-",
            stock: entry.stock,
            purchasePrice,
            salePrice,
            marginPercent: Math.round(marginPercent * 10) / 10,
            stockValue,
            potentialRevenue,
            potentialProfit,
          };
        })
        .sort((a, b) => b.potentialProfit - a.potentialProfit),
      comparison,
      productList: entries.map((entry) => ({
        name: entry.productCatalog.name,
        code: entry.productCatalog.code || "-",
        category: entry.productCatalog.category.name || "-",
        branch: entry.branch?.name || "-",
        stock: entry.stock,
        minimumStock: entry.productCatalog.minimumStock,
        purchasePrice: Number(entry.productCatalog.purchasePrice),
        salePrice: Number(entry.productCatalog.salePrice),
        stockValue: entry.stock * Number(entry.productCatalog.purchasePrice),
        saleValue: entry.stock * Number(entry.productCatalog.salePrice),
        status:
          entry.stock === 0
            ? "agotado"
            : entry.productCatalog.minimumStock > 0 &&
                entry.stock <= entry.productCatalog.minimumStock
              ? "bajo"
              : "ok",
      })),
    };
  }
}
