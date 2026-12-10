import type { Prisma, PrismaClient } from "@prisma/client";
import {
  getInventorySummaryByCatalog,
  getNormalizedInventoryEntries,
} from "@/modules/products-catalog/infrastructure/prisma/inventory-metrics";
import {
  getCatalogPricingMap,
  getProductPricingMap,
  resolveItemUnitCost,
} from "@/modules/products-catalog/infrastructure/prisma/pricing";
import type {
  DashboardFinancialFilters,
  DashboardFinancialQueryRepository,
} from "../../application/ports/dashboard-financial-query-repository";

export class PrismaDashboardFinancialQueryRepository implements DashboardFinancialQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getSummary(filters: DashboardFinancialFilters) {
    const expensesWhere: Prisma.ExpenseWhereInput = {};

    if (filters.expensesStart && filters.expensesEnd) {
      expensesWhere.date = {
        gte: new Date(filters.expensesStart),
        lte: new Date(`${filters.expensesEnd}T23:59:59`),
      };
    }

    if (filters.expensesBranch && filters.expensesBranch !== "all") {
      expensesWhere.branchId = filters.expensesBranch;
    }

    const movementWhere: Prisma.CashMovementWhereInput = {
      type: "expense",
      status: "posted",
      ...(filters.expensesStart && filters.expensesEnd
        ? {
            createdAt: {
              gte: new Date(filters.expensesStart),
              lte: new Date(`${filters.expensesEnd}T23:59:59`),
            },
          }
        : {}),
      ...(filters.expensesBranch && filters.expensesBranch !== "all"
        ? { branchId: filters.expensesBranch }
        : {}),
    };
    const ledgerExpenseRows = await this.prisma.cashMovement.findMany({
      where: movementWhere,
      select: { amount: true, referenceId: true },
    });
    const ledgerExpenseIds = ledgerExpenseRows.map(
      (movement) => movement.referenceId,
    );
    const [expenses, inventoryEntries, sales] = await Promise.all([
      this.prisma.expense.aggregate({
        where: {
          ...expensesWhere,
          ...(ledgerExpenseIds.length > 0
            ? { id: { notIn: ledgerExpenseIds } }
            : {}),
        },
        _sum: { amount: true },
        _count: true,
      }),
      getNormalizedInventoryEntries(
        {
          branchId: filters.inventoryBranch || "all",
        },
        this.prisma,
      ),
      this.prisma.sale.findMany({
        where: {
          ...(filters.salesStart && filters.salesEnd
            ? {
                createdAt: {
                  gte: new Date(filters.salesStart),
                  lte: new Date(`${filters.salesEnd}T23:59:59`),
                },
              }
            : {}),
          ...(filters.salesBranch && filters.salesBranch !== "all"
            ? { branchId: filters.salesBranch }
            : {}),
        },
        select: {
          total: true,
          items: {
            select: {
              quantity: true,
              unitCost: true,
              productId: true,
              productCatalogId: true,
            },
          },
        },
      }),
    ]);

    const inventorySummary = getInventorySummaryByCatalog(inventoryEntries);
    const ledgerExpenseTotal = ledgerExpenseRows.reduce(
      (total, movement) => total + Number(movement.amount),
      0,
    );
    const legacyExpenseTotal = Number(expenses._sum.amount || 0);
    const hasLedgerExpenses = ledgerExpenseRows.length > 0;
    const salesPricingMap = await getProductPricingMap(
      sales.flatMap((sale) => sale.items.map((item) => item.productId)),
    );
    const salesCatalogPricingMap = await getCatalogPricingMap(
      sales
        .flatMap((sale) => sale.items.map((item) => item.productCatalogId))
        .filter((catalogId): catalogId is string => Boolean(catalogId)),
    );

    let totalSales = 0;
    let totalCost = 0;

    for (const sale of sales) {
      totalSales += Number(sale.total);
      for (const item of sale.items) {
        totalCost +=
          item.quantity *
          resolveItemUnitCost(item, salesCatalogPricingMap, salesPricingMap);
      }
    }

    const profit = totalSales - totalCost;
    const profitPercentage = totalSales > 0 ? (profit / totalSales) * 100 : 0;

    return {
      expenses: {
        total: hasLedgerExpenses ? ledgerExpenseTotal : legacyExpenseTotal,
        count: hasLedgerExpenses
          ? ledgerExpenseRows.length + (expenses._count || 0)
          : expenses._count || 0,
      },
      inventory: {
        totalProducts: inventorySummary.totalProducts,
        totalInvestment: inventorySummary.totalInvestment,
      },
      sales: {
        totalSales,
        totalInvestment: totalCost,
        profit,
        profitPercentage,
      },
    };
  }
}
