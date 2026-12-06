import type { Prisma, PrismaClient } from "@prisma/client";
import {
  getCatalogPricingMap,
  getProductPricingMap,
  resolveItemUnitCost,
} from "@/modules/products-catalog/infrastructure/prisma/pricing";
import type {
  ReportsFinancialFilters,
  ReportsFinancialQueryRepository,
} from "../../application/ports/reports-financial-query-repository";
import { boliviaDateRange } from "@/lib/server/date-utils";

type FinancialSaleRecord = Awaited<
  ReturnType<PrismaReportsFinancialQueryRepository["fetchSales"]>
>[number];

type FinancialInstallationRecord = Awaited<
  ReturnType<
    PrismaReportsFinancialQueryRepository["fetchInstallationsBySaleIds"]
  >
>[number];

export class PrismaReportsFinancialQueryRepository implements ReportsFinancialQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getReport(filters: ReportsFinancialFilters) {
    const salesWhere = buildCompletedSalesWhere(filters);
    const expensesWhere = buildExpensesWhere(filters);
    const purchasesWhere = buildPurchasesWhere(filters);

    const [
      sales,
      expenseSummary,
      expenseEntries,
      expensesByCategory,
      purchasesSummary,
      receivableSummary,
      payableSummary,
    ] = await Promise.all([
      this.fetchSales(salesWhere),
      this.prisma.expense.aggregate({
        where: expensesWhere,
        _sum: { amount: true },
      }),
      this.prisma.expense.findMany({
        where: expensesWhere,
        select: {
          amount: true,
          category: true,
          date: true,
        },
      }),
      this.prisma.expense.groupBy({
        by: ["category"],
        where: expensesWhere,
        _sum: { amount: true },
      }),
      this.prisma.purchase.aggregate({
        where: purchasesWhere,
        _sum: { total: true },
      }),
      this.prisma.client.aggregate({
        where: { active: true, creditBalance: { gt: 0 } },
        _sum: { creditBalance: true },
      }),
      this.prisma.purchase.aggregate({
        where: {
          status: { notIn: ["pagada", "finalizado", "cancelada"] },
          ...(filters.branchId && filters.branchId !== "all"
            ? { branchId: filters.branchId }
            : {}),
        },
        _sum: { total: true },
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

    const installationCostsBySaleId = await this.buildInstallationCostsBySaleId(
      sales.map((sale) => sale.id),
    );

    const salesBreakdown = calculateSalesFinancialBreakdown(
      sales,
      installationCostsBySaleId,
      pricingMap,
      catalogPricingMap,
    );

    const totalIncome = salesBreakdown.totalIncome;
    const totalCost = salesBreakdown.totalCost;
    const totalExpenses = Number(expenseSummary._sum.amount || 0);
    const totalPurchases = Number(purchasesSummary._sum.total || 0);
    const netProfit = totalIncome - totalCost - totalExpenses;
    const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;
    const roi = totalPurchases > 0 ? (netProfit / totalPurchases) * 100 : 0;
    const accountsReceivable = Number(
      receivableSummary._sum.creditBalance || 0,
    );
    const accountsPayable = Number(payableSummary._sum.total || 0);

    const incomeByDayMap = salesBreakdown.incomeByDayMap;

    for (const expense of expenseEntries) {
      const date = expense.date.toISOString().split("T")[0];
      const current = incomeByDayMap.get(date) || {
        income: 0,
        expenses: 0,
        profit: 0,
      };
      incomeByDayMap.set(date, {
        income: current.income,
        expenses: current.expenses + Number(expense.amount),
        profit: current.profit - Number(expense.amount),
      });
    }

    const incomeByDay = Array.from(incomeByDayMap.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const cashFlow: Array<{
      date: string;
      inflow: number;
      outflow: number;
      balance: number;
    }> = [];
    let balance = 0;
    for (const day of incomeByDay) {
      const inflow = day.income;
      const outflow = day.expenses;
      balance += inflow - outflow;
      cashFlow.push({ date: day.date, inflow, outflow, balance });
    }

    let comparison:
      | {
          totalIncome: number;
          totalExpenses: number;
          netProfit: number;
          profitMargin: number;
        }
      | undefined;

    if (filters.compare && filters.startDate && filters.endDate) {
      comparison = await this.buildComparison(filters);
    }

    return {
      totalIncome,
      totalExpenses,
      totalPurchases,
      netProfit,
      profitMargin,
      roi,
      accountsReceivable,
      accountsPayable,
      incomeByDay,
      expensesByCategory: expensesByCategory.map((entry) => ({
        category: entry.category || "Otros",
        amount: Number(entry._sum.amount || 0),
      })),
      incomeByPaymentMethod: Array.from(
        salesBreakdown.incomeByMethodMap.entries(),
      ).map(([method, amount]) => ({ method, amount })),
      cashFlow,
      profitByBranch: Array.from(
        salesBreakdown.profitByBranchMap.entries(),
      ).map(([branch, data]) => ({
        branch,
        ...data,
      })),
      comparison,
    };
  }

  private fetchSales(where: Prisma.SaleWhereInput) {
    return this.prisma.sale.findMany({
      where,
      select: {
        id: true,
        total: true,
        date: true,
        paymentMethod: true,
        branch: {
          select: { name: true },
        },
        items: {
          select: {
            quantity: true,
            unitCost: true,
            productId: true,
            productCatalogId: true,
          },
        },
      },
    });
  }

  private fetchInstallationsBySaleIds(saleIds: string[]) {
    if (saleIds.length === 0) {
      return Promise.resolve(
        [] as Array<{
          saleId: string | null;
          installationCost: number | null;
          kits: Array<{ quantity: number; unitPrice: number }>;
        }>,
      );
    }

    return this.prisma.installation.findMany({
      where: {
        saleId: {
          in: saleIds,
        },
      },
      select: {
        saleId: true,
        installationCost: true,
        kits: {
          select: {
            quantity: true,
            unitPrice: true,
          },
        },
      },
    });
  }

  private async buildInstallationCostsBySaleId(saleIds: string[]) {
    const installations = await this.fetchInstallationsBySaleIds(saleIds);
    return installations.reduce((map, installation) => {
      if (!installation.saleId) {
        return map;
      }

      const current = map.get(installation.saleId) || 0;
      const kitsTotal = installation.kits.reduce(
        (sum, kit) => sum + kit.quantity * Number(kit.unitPrice),
        0,
      );

      map.set(
        installation.saleId,
        current + kitsTotal + Number(installation.installationCost || 0),
      );
      return map;
    }, new Map<string, number>());
  }

  private async buildComparison(filters: ReportsFinancialFilters) {
    // Use Bolivia-aware day boundaries to compute the diff so the comparison
    // period stays aligned to local calendar days and doesn't drift by the
    // UTC-4 offset on each end.
    const { startOfDayBolivia, endOfDayBolivia } =
      await import("@/lib/server/date-utils");
    const currentStart = startOfDayBolivia(filters.startDate as string);
    const currentEnd = endOfDayBolivia(filters.endDate as string);
    const diff = currentEnd.getTime() - currentStart.getTime();

    // Shift the current window back by exactly one period length, staying
    // in whole-day Bolivia boundaries.
    const prevStartMs = currentStart.getTime() - diff - 1; // step back by diff (minus 1 ms to land inside previous day)
    const prevEndMs = currentStart.getTime() - 1; // 1 ms before current period starts

    // Extract YYYY-MM-DD in Bolivia time for the boundary helpers
    const toBoliviaDateStr = (ms: number) =>
      new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(
        new Date(ms),
      );

    const previousFilters: ReportsFinancialFilters = {
      startDate: toBoliviaDateStr(prevStartMs),
      endDate: toBoliviaDateStr(prevEndMs),
      branchId: filters.branchId,
      compare: false,
    };

    const previousSalesWhere = buildCompletedSalesWhere(previousFilters);
    const previousExpensesWhere = buildExpensesWhere(previousFilters);

    const [previousSales, previousExpensesSummary] = await Promise.all([
      this.fetchSales(previousSalesWhere),
      this.prisma.expense.aggregate({
        where: previousExpensesWhere,
        _sum: { amount: true },
      }),
    ]);

    const previousPricingMap = await getProductPricingMap(
      previousSales.flatMap((sale) => sale.items.map((item) => item.productId)),
    );
    const previousCatalogPricingMap = await getCatalogPricingMap(
      previousSales
        .flatMap((sale) => sale.items.map((item) => item.productCatalogId))
        .filter((catalogId): catalogId is string => Boolean(catalogId)),
    );
    const previousInstallationCosts = await this.buildInstallationCostsBySaleId(
      previousSales.map((sale) => sale.id),
    );
    const previousSalesBreakdown = calculateSalesFinancialBreakdown(
      previousSales,
      previousInstallationCosts,
      previousPricingMap,
      previousCatalogPricingMap,
    );

    const previousIncome = previousSalesBreakdown.totalIncome;
    const previousNetProfit =
      previousIncome -
      previousSalesBreakdown.totalCost -
      Number(previousExpensesSummary._sum.amount || 0);
    const previousProfitMargin =
      previousIncome > 0 ? (previousNetProfit / previousIncome) * 100 : 0;

    return {
      totalIncome: previousIncome,
      totalExpenses: Number(previousExpensesSummary._sum.amount || 0),
      netProfit: previousNetProfit,
      profitMargin: previousProfitMargin,
    };
  }
}

function buildCompletedSalesWhere(
  filters: ReportsFinancialFilters,
): Prisma.SaleWhereInput {
  const where: Prisma.SaleWhereInput = {
    status: "completada",
  };

  if (filters.startDate && filters.endDate) {
    where.date = boliviaDateRange(filters.startDate, filters.endDate);
  }

  if (filters.branchId && filters.branchId !== "all") {
    where.branchId = filters.branchId;
  }

  return where;
}

function buildExpensesWhere(
  filters: ReportsFinancialFilters,
): Prisma.ExpenseWhereInput {
  const where: Prisma.ExpenseWhereInput = {};

  if (filters.startDate && filters.endDate) {
    where.date = boliviaDateRange(filters.startDate, filters.endDate);
  }

  if (filters.branchId && filters.branchId !== "all") {
    where.branchId = filters.branchId;
  }

  return where;
}

function buildPurchasesWhere(
  filters: ReportsFinancialFilters,
): Prisma.PurchaseWhereInput {
  const where: Prisma.PurchaseWhereInput = {
    status: { not: "cancelada" },
  };

  if (filters.startDate && filters.endDate) {
    where.date = boliviaDateRange(filters.startDate, filters.endDate);
  }

  if (filters.branchId && filters.branchId !== "all") {
    where.branchId = filters.branchId;
  }

  return where;
}

function calculateSalesFinancialBreakdown(
  sales: FinancialSaleRecord[],
  installationCostsBySaleId: Map<string, number>,
  pricingMap: Awaited<ReturnType<typeof getProductPricingMap>>,
  catalogPricingMap: Awaited<ReturnType<typeof getCatalogPricingMap>>,
) {
  let totalIncome = 0;
  let totalCost = 0;
  const incomeByDayMap = new Map<
    string,
    { income: number; expenses: number; profit: number }
  >();
  const profitByBranchMap = new Map<
    string,
    { income: number; expenses: number; profit: number }
  >();
  const incomeByMethodMap = new Map<string, number>();

  for (const sale of sales) {
    totalIncome += Number(sale.total);
    const date = sale.date.toISOString().split("T")[0];

    const itemsCost = sale.items.reduce((sum, item) => {
      return (
        sum +
        item.quantity *
          Number(resolveItemUnitCost(item, catalogPricingMap, pricingMap))
      );
    }, 0);

    const saleCost = itemsCost + (installationCostsBySaleId.get(sale.id) || 0);
    totalCost += saleCost;

    const current = incomeByDayMap.get(date) || {
      income: 0,
      expenses: 0,
      profit: 0,
    };
    incomeByDayMap.set(date, {
      income: current.income + Number(sale.total),
      expenses: current.expenses,
      profit: current.profit + (Number(sale.total) - saleCost),
    });

    const method = sale.paymentMethod || "efectivo";
    incomeByMethodMap.set(
      method,
      (incomeByMethodMap.get(method) || 0) + Number(sale.total),
    );

    const branchName = sale.branch?.name || "Sin sucursal";
    const branchData = profitByBranchMap.get(branchName) || {
      income: 0,
      expenses: 0,
      profit: 0,
    };
    profitByBranchMap.set(branchName, {
      income: branchData.income + Number(sale.total),
      expenses: branchData.expenses,
      profit: branchData.profit + (Number(sale.total) - saleCost),
    });
  }

  return {
    totalIncome,
    totalCost,
    incomeByDayMap,
    profitByBranchMap,
    incomeByMethodMap,
  };
}
