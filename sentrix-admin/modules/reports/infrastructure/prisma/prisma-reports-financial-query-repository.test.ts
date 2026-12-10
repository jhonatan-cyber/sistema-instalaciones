import { beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaReportsFinancialQueryRepository } from "./prisma-reports-financial-query-repository";

type ReportsFinancialPrismaClient = ConstructorParameters<
  typeof PrismaReportsFinancialQueryRepository
>[0];

const { getProductPricingMapMock, getCatalogPricingMapMock } = vi.hoisted(
  () => ({
    getProductPricingMapMock: vi.fn(),
    getCatalogPricingMapMock: vi.fn(),
  }),
);

vi.mock("@/modules/products-catalog/infrastructure/prisma/pricing", () => ({
  getProductPricingMap: getProductPricingMapMock,
  getCatalogPricingMap: getCatalogPricingMapMock,
  resolveTransactionPricing: vi.fn(
    (
      item: { productId?: string | null; productCatalogId?: string | null },
      catalogPricingMap: Map<string, { purchasePrice: number }>,
      pricingMap: Map<string, { purchasePrice: number }>,
    ) => {
      if (item.productCatalogId) {
        return catalogPricingMap.get(item.productCatalogId) ?? null;
      }

      if (item.productId) {
        return pricingMap.get(item.productId) ?? null;
      }

      return null;
    },
  ),
  resolveItemUnitCost: vi.fn(
    (
      item: {
        productId?: string | null;
        productCatalogId?: string | null;
        unitCost?: unknown;
      },
      catalogPricingMap: Map<string, { purchasePrice: number }>,
      pricingMap: Map<string, { purchasePrice: number }>,
    ) => {
      if (item.unitCost !== null && item.unitCost !== undefined) {
        return Number(item.unitCost);
      }

      if (item.productCatalogId) {
        return catalogPricingMap.get(item.productCatalogId)?.purchasePrice ?? 0;
      }

      return pricingMap.get(item.productId ?? "")?.purchasePrice ?? 0;
    },
  ),
}));

describe("PrismaReportsFinancialQueryRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses batched queries and aggregates for the financial report", async () => {
    const prisma = {
      sale: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([
            {
              id: "sale-1",
              total: 100,
              date: new Date("2026-04-24T10:00:00.000Z"),
              paymentMethod: "efectivo",
              branch: { name: "Central" },
              items: [
                {
                  quantity: 2,
                  productId: "product-1",
                  productCatalogId: null,
                },
              ],
            },
          ])
          .mockResolvedValueOnce([
            {
              id: "sale-prev-1",
              total: 60,
              date: new Date("2026-03-30T10:00:00.000Z"),
              paymentMethod: "qr",
              branch: { name: "Central" },
              items: [
                {
                  quantity: 1,
                  productId: "product-1",
                  productCatalogId: null,
                },
              ],
            },
          ]),
      },
      installation: {
        findMany: vi
          .fn()
          .mockResolvedValueOnce([
            {
              saleId: "sale-1",
              installationCost: 5,
              kits: [{ quantity: 1, unitPrice: 10 }],
            },
          ])
          .mockResolvedValueOnce([]),
      },
      expense: {
        aggregate: vi
          .fn()
          .mockResolvedValueOnce({ _sum: { amount: 20 } })
          .mockResolvedValueOnce({ _sum: { amount: 10 } }),
        findMany: vi.fn().mockResolvedValue([
          {
            amount: 20,
            category: "Operativo",
            date: new Date("2026-04-24T12:00:00.000Z"),
          },
        ]),
        groupBy: vi.fn().mockResolvedValue([
          {
            category: "Operativo",
            _sum: { amount: 20 },
          },
        ]),
      },
      purchase: {
        aggregate: vi
          .fn()
          .mockResolvedValueOnce({
            _sum: { total: 40 },
          })
          .mockResolvedValueOnce({
            _sum: { total: 0 },
          }),
      },
      client: {
        aggregate: vi.fn().mockResolvedValue({
          _sum: { creditBalance: 0 },
        }),
      },
    };

    getProductPricingMapMock
      .mockResolvedValueOnce(new Map([["product-1", { purchasePrice: 15 }]]))
      .mockResolvedValueOnce(new Map([["product-1", { purchasePrice: 15 }]]));
    getCatalogPricingMapMock
      .mockResolvedValueOnce(new Map())
      .mockResolvedValueOnce(new Map());

    const repository = new PrismaReportsFinancialQueryRepository(
      prisma as unknown as ReportsFinancialPrismaClient,
    );

    const report = await repository.getReport({
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "branch-1",
      compare: true,
    });

    expect(prisma.installation.findMany).toHaveBeenNthCalledWith(1, {
      where: {
        saleId: {
          in: ["sale-1"],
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
    expect(prisma.expense.aggregate).toHaveBeenCalled();
    expect(prisma.expense.groupBy).toHaveBeenCalledWith({
      by: ["category"],
      where: expect.any(Object),
      _sum: { amount: true },
    });
    expect(prisma.purchase.aggregate).toHaveBeenCalledWith({
      where: expect.any(Object),
      _sum: { total: true },
    });
    expect(report.totalIncome).toBe(100);
    expect(report.totalExpenses).toBe(20);
    expect(report.totalPurchases).toBe(40);
    expect(report.netProfit).toBe(35);
    expect(report.expensesByCategory).toEqual([
      { category: "Operativo", amount: 20 },
    ]);
    expect(report.comparison).toEqual({
      totalIncome: 60,
      totalExpenses: 10,
      netProfit: 35,
      profitMargin: expect.closeTo(58.3333333333, 5),
    });
  });
});
