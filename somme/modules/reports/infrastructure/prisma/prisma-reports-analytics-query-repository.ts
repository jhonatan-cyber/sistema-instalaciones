import type { Prisma, PrismaClient } from "@prisma/client";
import {
  getCatalogPricingMap,
  getProductPricingMap,
  resolveItemName,
  resolveItemUnitCost,
  resolveTransactionPricing,
} from "@/modules/products-catalog/infrastructure/prisma/pricing";
import type {
  ReportsAnalyticsFilters,
  ReportsAnalyticsQueryRepository,
} from "../../application/ports/reports-analytics-query-repository";
import { boliviaDateRange } from "@/lib/server/date-utils";

export class PrismaReportsAnalyticsQueryRepository implements ReportsAnalyticsQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getAnalytics(filters: ReportsAnalyticsFilters) {
    const salesWhere = buildSalesAnalyticsWhere(filters);
    const quotationsWhere = buildQuotationsAnalyticsWhere(filters);
    const withdrawalsWhere = buildWithdrawalsAnalyticsWhere(filters);

    const [
      sales,
      totalCompletedSalesCount,
      totalQuotationsCount,
      withdrawalSummary,
      withdrawalsByReason,
    ] = await Promise.all([
      this.prisma.sale.findMany({
        where: salesWhere,
        select: {
          id: true,
          clientId: true,
          total: true,
          createdAt: true,
          branch: {
            select: { name: true },
          },
          items: {
            select: {
              productId: true,
              productCatalogId: true,
              quantity: true,
              subtotal: true,
              unitCost: true,
              productName: true,
            },
          },
        },
      }),
      this.prisma.sale.count({
        where: {
          ...salesWhere,
          status: "completada",
        },
      }),
      this.prisma.quotation.count({
        where: quotationsWhere,
      }),
      this.prisma.withdrawal.aggregate({
        where: withdrawalsWhere,
        _count: true,
        _sum: {
          quantity: true,
        },
      }),
      this.prisma.withdrawal.groupBy({
        by: ["reason"],
        where: withdrawalsWhere,
        _sum: {
          quantity: true,
        },
      }),
    ]);

    const pricingMap = await getProductPricingMap(
      sales.flatMap((sale) => sale.items.map((item) => item.productId)),
    );
    const catalogPricingMap = await getCatalogPricingMap(
      sales
        .flatMap((sale) => sale.items.map((item) => item.productCatalogId))
        .filter((catalogId): catalogId is string => Boolean(catalogId)),
    );

    const clientPurchases = new Map<string, number>();
    for (const sale of sales) {
      if (sale.clientId) {
        clientPurchases.set(
          sale.clientId,
          (clientPurchases.get(sale.clientId) || 0) + 1,
        );
      }
    }

    const repeatCustomers = Array.from(clientPurchases.values()).filter(
      (count) => count > 1,
    ).length;
    const totalCustomers = clientPurchases.size;
    const customerRetention =
      totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0;

    const totalSales = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
    const averageOrderValue = sales.length > 0 ? totalSales / sales.length : 0;
    const conversionRate =
      totalQuotationsCount > 0
        ? (totalCompletedSalesCount / totalQuotationsCount) * 100
        : 0;

    const hourMap = new Map<string, number>();
    const salesByDayMap = new Map<string, number>();
    const productMap = new Map<
      string,
      { sales: number; profit: number; stock: number; quantity: number }
    >();
    const branchMap = new Map<
      string,
      { sales: number; customers: Set<string>; orders: number }
    >();

    for (const sale of sales) {
      const hour = `${sale.createdAt.getHours().toString().padStart(2, "0")}:00`;
      hourMap.set(hour, (hourMap.get(hour) || 0) + Number(sale.total));

      const date = sale.createdAt.toISOString().split("T")[0];
      salesByDayMap.set(
        date,
        (salesByDayMap.get(date) || 0) + Number(sale.total),
      );

      for (const item of sale.items) {
        const resolvedPricing = resolveTransactionPricing(
          item,
          catalogPricingMap,
          pricingMap,
        );
        const productName =
          resolveItemName(item, catalogPricingMap, pricingMap) || "Desconocido";
        const current = productMap.get(productName) || {
          sales: 0,
          profit: 0,
          stock: resolvedPricing?.stock || 0,
          quantity: 0,
        };
        const itemProfit =
          Number(item.subtotal) -
          item.quantity *
            resolveItemUnitCost(item, catalogPricingMap, pricingMap);

        productMap.set(productName, {
          sales: current.sales + Number(item.subtotal),
          profit: current.profit + itemProfit,
          stock: resolvedPricing?.stock || current.stock,
          quantity: current.quantity + item.quantity,
        });
      }

      const branchName = sale.branch?.name || "Sin sucursal";
      const currentBranch = branchMap.get(branchName) || {
        sales: 0,
        customers: new Set<string>(),
        orders: 0,
      };

      if (sale.clientId) {
        currentBranch.customers.add(sale.clientId);
      }

      branchMap.set(branchName, {
        sales: currentBranch.sales + Number(sale.total),
        customers: currentBranch.customers,
        orders: currentBranch.orders + 1,
      });
    }

    return {
      customerRetention,
      averageOrderValue,
      conversionRate,
      topSellingHours: Array.from(hourMap.entries())
        .map(([hour, sales]) => ({ hour, sales }))
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 12),
      salesTrend: Array.from(salesByDayMap.entries())
        .map(([date, sales]) => ({
          date,
          sales,
          forecast: sales * 1.1,
        }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      customerSegments: [
        {
          segment: "VIP",
          count: Math.floor(totalCustomers * 0.2),
          value: totalSales * 0.5,
        },
        {
          segment: "Regular",
          count: Math.floor(totalCustomers * 0.5),
          value: totalSales * 0.35,
        },
        {
          segment: "Nuevo",
          count: Math.floor(totalCustomers * 0.3),
          value: totalSales * 0.15,
        },
      ],
      productPerformance: Array.from(productMap.entries())
        .map(([product, data]) => ({
          product,
          ...data,
        }))
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 10),
      branchPerformance: Array.from(branchMap.entries()).map(
        ([branch, data]) => ({
          branch,
          sales: data.sales,
          customers: data.customers.size,
          orders: data.orders,
        }),
      ),
      withdrawalStats: {
        total: withdrawalSummary._count || 0,
        items: withdrawalSummary._sum.quantity || 0,
        byReason: withdrawalsByReason.map((entry) => ({
          reason: entry.reason,
          quantity: entry._sum.quantity || 0,
        })),
      },
    };
  }
}

function buildSalesAnalyticsWhere(
  filters: ReportsAnalyticsFilters,
): Prisma.SaleWhereInput {
  const where: Prisma.SaleWhereInput = {};

  if (filters.startDate && filters.endDate) {
    where.createdAt = boliviaDateRange(filters.startDate, filters.endDate);
  }

  if (filters.branchId) {
    where.branchId = filters.branchId;
  }

  return where;
}

function buildQuotationsAnalyticsWhere(
  filters: ReportsAnalyticsFilters,
): Prisma.QuotationWhereInput {
  const where: Prisma.QuotationWhereInput = {};

  if (filters.startDate && filters.endDate) {
    where.createdAt = boliviaDateRange(filters.startDate, filters.endDate);
  }

  if (filters.branchId) {
    where.seller = {
      branchId: filters.branchId,
    };
  }

  return where;
}

function buildWithdrawalsAnalyticsWhere(
  filters: ReportsAnalyticsFilters,
): Prisma.WithdrawalWhereInput {
  const where: Prisma.WithdrawalWhereInput = {};

  if (filters.startDate && filters.endDate) {
    where.date = boliviaDateRange(filters.startDate, filters.endDate);
  }

  if (filters.branchId) {
    where.branchId = filters.branchId;
  }

  return where;
}
