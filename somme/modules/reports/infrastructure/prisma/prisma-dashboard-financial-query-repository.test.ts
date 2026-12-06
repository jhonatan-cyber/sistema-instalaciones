import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getProductPricingMapMock,
  getCatalogPricingMapMock,
  resolveItemUnitCostMock,
} = vi.hoisted(() => ({
  getProductPricingMapMock: vi.fn(),
  getCatalogPricingMapMock: vi.fn(),
  resolveItemUnitCostMock: vi.fn(),
}));

vi.mock("@/modules/products-catalog/infrastructure/prisma/pricing", () => ({
  getProductPricingMap: getProductPricingMapMock,
  getCatalogPricingMap: getCatalogPricingMapMock,
  resolveItemUnitCost: resolveItemUnitCostMock,
}));

vi.mock(
  "@/modules/products-catalog/infrastructure/prisma/inventory-metrics",
  () => ({
    getNormalizedInventoryEntries: vi.fn().mockResolvedValue([]),
    getInventorySummaryByCatalog: vi.fn().mockReturnValue({
      totalProducts: 0,
      totalInvestment: 0,
    }),
  }),
);

import { PrismaDashboardFinancialQueryRepository } from "./prisma-dashboard-financial-query-repository";

type DashboardFinancialPrismaClient = ConstructorParameters<
  typeof PrismaDashboardFinancialQueryRepository
>[0];

describe("PrismaDashboardFinancialQueryRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProductPricingMapMock.mockResolvedValue(new Map());
    getCatalogPricingMapMock.mockResolvedValue(new Map());
  });

  function buildPrisma(
    items: Array<{ quantity: number; unitCost: number | null }>,
  ) {
    return {
      cashMovement: { findMany: vi.fn().mockResolvedValue([]) },
      expense: {
        aggregate: vi
          .fn()
          .mockResolvedValue({ _sum: { amount: 0 }, _count: 0 }),
      },
      sale: {
        findMany: vi.fn().mockResolvedValue([{ total: 100, items }]),
      },
    };
  }

  it("mantiene la ganancia congelada al editar el precio de compra del producto", async () => {
    const prisma = buildPrisma([{ quantity: 2, unitCost: 15 }]);
    // El costo congelado de la linea manda; el precio vigente ya subio a 90.
    resolveItemUnitCostMock.mockReturnValue(15);

    const repository = new PrismaDashboardFinancialQueryRepository(
      prisma as unknown as DashboardFinancialPrismaClient,
    );

    const summary = await repository.getSummary({
      expensesStart: "2026-04-01",
      expensesEnd: "2026-04-30",
      expensesBranch: "all",
      inventoryBranch: "all",
      salesBranch: "all",
      salesStart: "2026-04-01",
      salesEnd: "2026-04-30",
    });

    expect(summary.sales).toEqual({
      totalSales: 100,
      totalInvestment: 30,
      profit: 70,
      profitPercentage: 70,
    });
  });

  it("usa el costo congelado por linea, no el promedio del mapa de precios", async () => {
    const prisma = buildPrisma([
      { quantity: 1, unitCost: 10 },
      { quantity: 1, unitCost: 40 },
    ]);
    resolveItemUnitCostMock.mockImplementation(
      (item: { unitCost: number | null }) => item.unitCost,
    );

    const repository = new PrismaDashboardFinancialQueryRepository(
      prisma as unknown as DashboardFinancialPrismaClient,
    );

    const summary = await repository.getSummary({
      expensesStart: "2026-04-01",
      expensesEnd: "2026-04-30",
      expensesBranch: "all",
      inventoryBranch: "all",
      salesBranch: "all",
      salesStart: "2026-04-01",
      salesEnd: "2026-04-30",
    });

    expect(summary.sales.totalInvestment).toBe(50);
    expect(summary.sales.profit).toBe(50);
  });
});
