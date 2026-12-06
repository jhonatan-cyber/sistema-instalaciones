import type { Prisma, PrismaClient } from "@prisma/client";
import {
  getCatalogPricingMap,
  getProductPricingMap,
  resolveItemName,
  resolveItemUnitCost,
} from "@/modules/products-catalog/infrastructure/prisma/pricing";
import type {
  ReportsSalesFilters,
  ReportsSalesQueryRepository,
} from "../../application/ports/reports-sales-query-repository";
import {
  boliviaDateRange,
  startOfDayBolivia,
  endOfDayBolivia,
} from "@/lib/server/date-utils";
import { allocateSalePayments } from "@/modules/cash/domain/cash-income";

type SalesListRecord = Awaited<
  ReturnType<PrismaReportsSalesQueryRepository["fetchSalesList"]>
>[number];

type SaleItemPricingRef = {
  quantity: number;
  subtotal: unknown;
  unitCost?: unknown;
  productName?: string | null;
  productId: string;
  productCatalogId: string | null;
};

type AggregatedProduct = {
  productId: string;
  productCatalogId: string | null;
  quantity: number;
  revenue: number;
  unitCost: unknown;
  productName?: string | null;
};

/**
 * Agrupa lineas de venta por producto/catalogo conservando el costo congelado
 * de la linea. `prisma.saleItem.groupBy` no permite seleccionar campos no
 * agregados, asi que el snapshot de costo se pierde si se agrupa en SQL.
 */
function aggregateTopProducts(
  items: SaleItemPricingRef[],
  limit: number,
): AggregatedProduct[] {
  const grouped = new Map<string, AggregatedProduct>();

  for (const item of items) {
    const key = `${item.productCatalogId ?? ""}:${item.productId}`;
    const current = grouped.get(key) ?? {
      productId: item.productId,
      productCatalogId: item.productCatalogId,
      quantity: 0,
      revenue: 0,
      unitCost: item.unitCost,
      productName: item.productName,
    };

    current.quantity += item.quantity;
    current.revenue += Number(item.subtotal || 0);
    grouped.set(key, current);
  }

  return Array.from(grouped.values())
    .sort((left, right) => right.quantity - left.quantity)
    .slice(0, limit);
}

export class PrismaReportsSalesQueryRepository implements ReportsSalesQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getReport(filters: ReportsSalesFilters) {
    const where = buildCompletedSalesWhere(filters);

    const [
      salesAgg,
      cancelledSales,
      itemsAgg,
      uniqueCustomers,
      salesTimeline,
      allItems,
      paymentMethodSales,
      salesList,
    ] = await Promise.all([
      this.prisma.sale.aggregate({
        where,
        _sum: { total: true },
        _count: true,
      }),
      this.prisma.sale.count({
        where: {
          ...where,
          status: "cancelada",
        },
      }),
      this.prisma.saleItem.aggregate({
        where: { sale: where },
        _sum: { quantity: true },
      }),
      this.prisma.sale.findMany({
        where,
        select: { clientId: true },
        distinct: ["clientId"],
      }),
      this.fetchSalesTimeline(where),
      this.prisma.saleItem.findMany({
        where: { sale: where },
        select: {
          quantity: true,
          subtotal: true,
          unitCost: true,
          productName: true,
          productId: true,
          productCatalogId: true,
        },
      }),
      this.prisma.sale.findMany({
        where,
        select: {
          paymentMethod: true,
          payments: true,
          total: true,
        },
      }),
      this.fetchSalesList(where),
    ]);

    const totalSales = Number(salesAgg._sum.total || 0);
    const totalOrders = salesAgg._count || 0;
    const averageTicket = totalOrders > 0 ? totalSales / totalOrders : 0;
    const totalItems = itemsAgg._sum.quantity || 0;
    const totalCustomers = uniqueCustomers.filter(
      (sale) => sale.clientId,
    ).length;

    const pricingMaps = await this.loadPricingMaps({
      allItems,
      salesList,
    });

    // El top de productos se agrupa en memoria sobre `allItems` para poder usar
    // el costo congelado de cada linea en vez del precio de compra vigente.
    const topProducts = aggregateTopProducts(allItems, 10);

    const topProductsWithNames = topProducts.map((item) => {
      const name = resolveItemName(
        item,
        pricingMaps.catalogPricingMap,
        pricingMaps.productPricingMap,
      );
      const revenue = item.revenue;
      const investment =
        resolveItemUnitCost(
          item,
          pricingMaps.catalogPricingMap,
          pricingMaps.productPricingMap,
        ) * item.quantity;

      return {
        name: name || "Desconocido",
        quantity: item.quantity,
        total: revenue,
        investment,
        profit: revenue - investment,
      };
    });

    const totalInvestment = allItems.reduce((acc, item) => {
      return (
        acc +
        resolveItemUnitCost(
          item,
          pricingMaps.catalogPricingMap,
          pricingMaps.productPricingMap,
        ) *
          item.quantity
      );
    }, 0);

    const totalProfit = totalSales - totalInvestment;
    const profitMargin = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;

    const salesByDayMap = new Map<string, { total: number; orders: number }>();
    const salesByHourMap = new Map<string, { total: number; orders: number }>();

    for (const sale of salesTimeline) {
      const date = sale.date.toISOString().split("T")[0];
      const currentDay = salesByDayMap.get(date) || { total: 0, orders: 0 };
      salesByDayMap.set(date, {
        total: currentDay.total + Number(sale.total),
        orders: currentDay.orders + 1,
      });

      const hour = `${new Date(sale.date).getHours().toString().padStart(2, "0")}:00`;
      const currentHour = salesByHourMap.get(hour) || { total: 0, orders: 0 };
      salesByHourMap.set(hour, {
        total: currentHour.total + Number(sale.total),
        orders: currentHour.orders + 1,
      });
    }

    // Repartir cada venta entre sus métodos: las de pago dividido (Sale.payments)
    // aportan su monto por método en vez de caer completas en un bucket "mixto".
    const paymentMethodTotals = new Map<
      string,
      { total: number; count: number }
    >();
    for (const sale of paymentMethodSales) {
      const allocation = allocateSalePayments({
        paymentMethod: sale.paymentMethod,
        payments:
          (sale.payments as { method: string; amount: number }[] | null) ??
          undefined,
        total: Number(sale.total),
      });
      for (const [method, amount] of Object.entries(allocation)) {
        const current = paymentMethodTotals.get(method) || {
          total: 0,
          count: 0,
        };
        paymentMethodTotals.set(method, {
          total: current.total + amount,
          count: current.count + 1,
        });
      }
    }

    const formattedPaymentMethods = Array.from(
      paymentMethodTotals.entries(),
    ).map(([method, { total, count }]) => ({
      method,
      total,
      count,
      percentage: totalSales > 0 ? (total / totalSales) * 100 : 0,
    }));

    const salesByBranch = await this.buildSalesByBranch(
      where,
      filters.branchId,
    );

    const formattedSalesList = salesList.map((sale) => {
      const saleInvestment = sale.items.reduce((acc, item) => {
        return (
          acc +
          resolveItemUnitCost(
            item,
            pricingMaps.catalogPricingMap,
            pricingMaps.productPricingMap,
          ) *
            item.quantity
        );
      }, 0);

      return {
        id: sale.id.slice(-8).toUpperCase(),
        date: sale.date.toISOString(),
        client: sale.clientName || "Sin cliente",
        seller:
          `${sale.seller?.firstName || ""} ${sale.seller?.lastName || ""}`.trim(),
        branch: sale.branch?.name || "Global",
        paymentMethod: sale.paymentMethod || "efectivo",
        payments:
          (sale.payments as { method: string; amount: number }[] | null) ??
          undefined,
        products: sale.items
          .map((item) => {
            const name = resolveItemName(
              item,
              pricingMaps.catalogPricingMap,
              pricingMaps.productPricingMap,
            );
            return `${name || item.product?.name || "?"} (x${item.quantity})`;
          })
          .join(", "),
        subtotal: Number(sale.subtotal),
        discount: Number(sale.discount),
        total: Number(sale.total),
        investment: saleInvestment,
        profit: Number(sale.total) - saleInvestment,
      };
    });

    let comparison:
      | {
          totalSales: number;
          totalOrders: number;
          averageTicket: number;
          totalCustomers: number;
        }
      | undefined;

    if (filters.compare) {
      comparison = await this.buildComparison(filters);
    }

    return {
      totalSales,
      totalOrders,
      averageTicket,
      totalCustomers,
      totalItems,
      cancelledSales,
      totalInvestment,
      totalProfit,
      profitMargin,
      salesByDay: Array.from(salesByDayMap.entries()).map(([date, data]) => ({
        date,
        ...data,
      })),
      topProducts: topProductsWithNames,
      salesByBranch,
      salesByPaymentMethod: formattedPaymentMethods,
      salesByHour: Array.from(salesByHourMap.entries())
        .map(([hour, data]) => ({ hour, ...data }))
        .sort((a, b) => a.hour.localeCompare(b.hour)),
      salesList: formattedSalesList,
      comparison,
    };
  }

  private fetchSalesTimeline(where: Prisma.SaleWhereInput) {
    return this.prisma.sale.findMany({
      where,
      select: { date: true, total: true },
      orderBy: { date: "asc" },
    });
  }

  private fetchSalesList(where: Prisma.SaleWhereInput) {
    return this.prisma.sale.findMany({
      where,
      select: {
        id: true,
        date: true,
        clientName: true,
        total: true,
        subtotal: true,
        discount: true,
        paymentMethod: true,
        payments: true,
        branch: { select: { name: true } },
        seller: { select: { firstName: true, lastName: true } },
        items: {
          select: {
            quantity: true,
            price: true,
            subtotal: true,
            unitCost: true,
            productName: true,
            productId: true,
            productCatalogId: true,
            product: { select: { name: true } },
          },
        },
      },
      orderBy: { date: "asc" },
    });
  }

  private async loadPricingMaps(input: {
    allItems: Array<{ productId: string; productCatalogId: string | null }>;
    salesList: SalesListRecord[];
  }) {
    const productIds = new Set<string>();
    const catalogIds = new Set<string>();

    for (const item of input.allItems) {
      productIds.add(item.productId);
      if (item.productCatalogId) {
        catalogIds.add(item.productCatalogId);
      }
    }

    for (const sale of input.salesList) {
      for (const item of sale.items) {
        productIds.add(item.productId);
        if (item.productCatalogId) {
          catalogIds.add(item.productCatalogId);
        }
      }
    }

    const [productPricingMap, catalogPricingMap] = await Promise.all([
      getProductPricingMap(Array.from(productIds)),
      getCatalogPricingMap(Array.from(catalogIds)),
    ]);

    return { productPricingMap, catalogPricingMap };
  }

  private async buildSalesByBranch(
    where: Prisma.SaleWhereInput,
    branchId?: string | null,
  ): Promise<Array<{ branch: string; total: number; count: number }>> {
    if (branchId && branchId !== "all") {
      return [];
    }

    const branchSales = await this.prisma.sale.groupBy({
      by: ["branchId"],
      where,
      _sum: { total: true },
      _count: true,
    });

    const branchIds = branchSales
      .map((item) => item.branchId)
      .filter((item): item is string => Boolean(item));

    const branches = await this.prisma.branch.findMany({
      where: {
        id: {
          in: branchIds,
        },
      },
      select: {
        id: true,
        name: true,
      },
    });

    const branchNameMap = new Map(
      branches.map((branch) => [branch.id, branch.name]),
    );

    return branchSales
      .filter((item) => item.branchId !== null)
      .map((item) => ({
        branch: branchNameMap.get(item.branchId as string) || "Desconocido",
        total: Number(item._sum.total || 0),
        count: item._count,
      }))
      .sort((left, right) => right.total - left.total);
  }

  private async buildComparison(filters: ReportsSalesFilters) {
    const previousWhere = buildComparisonSalesWhere(filters);

    const [prevSalesAgg, prevUniqueCustomers] = await Promise.all([
      this.prisma.sale.aggregate({
        where: previousWhere,
        _sum: { total: true },
        _count: true,
      }),
      this.prisma.sale.findMany({
        where: previousWhere,
        select: { clientId: true },
        distinct: ["clientId"],
      }),
    ]);

    const prevTotalSales = Number(prevSalesAgg._sum.total || 0);
    const prevTotalOrders = prevSalesAgg._count || 0;

    return {
      totalSales: prevTotalSales,
      totalOrders: prevTotalOrders,
      averageTicket: prevTotalOrders > 0 ? prevTotalSales / prevTotalOrders : 0,
      totalCustomers: prevUniqueCustomers.filter((sale) => sale.clientId)
        .length,
    };
  }
}

function buildCompletedSalesWhere(
  filters: ReportsSalesFilters,
): Prisma.SaleWhereInput {
  const where: Prisma.SaleWhereInput = { status: "completada" };

  if (filters.startDate && filters.endDate) {
    where.date = boliviaDateRange(filters.startDate, filters.endDate);
  }

  if (filters.branchId && filters.branchId !== "all") {
    where.branchId = filters.branchId;
  }

  return where;
}

function buildComparisonSalesWhere(
  filters: ReportsSalesFilters,
): Prisma.SaleWhereInput {
  let prevStart: Date;
  let prevEnd: Date;

  if (filters.compareStartDate && filters.compareEndDate) {
    prevStart = startOfDayBolivia(filters.compareStartDate);
    prevEnd = endOfDayBolivia(filters.compareEndDate);
  } else {
    const start = startOfDayBolivia(filters.startDate || "");
    const end = endOfDayBolivia(filters.endDate || "");
    const diff = end.getTime() - start.getTime();
    prevStart = new Date(start.getTime() - diff);
    prevEnd = new Date(end.getTime() - diff);
  }

  const where: Prisma.SaleWhereInput = {
    status: "completada",
    date: { gte: prevStart, lte: prevEnd },
  };

  if (filters.branchId && filters.branchId !== "all") {
    where.branchId = filters.branchId;
  }

  return where;
}
