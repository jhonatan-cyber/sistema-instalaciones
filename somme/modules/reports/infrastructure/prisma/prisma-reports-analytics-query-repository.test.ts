import { beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaReportsAnalyticsQueryRepository } from "./prisma-reports-analytics-query-repository";

type ReportsAnalyticsPrismaClient = ConstructorParameters<
  typeof PrismaReportsAnalyticsQueryRepository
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
      catalogPricingMap: Map<
        string,
        { name: string; purchasePrice: number; stock: number }
      >,
      pricingMap: Map<
        string,
        { name: string; purchasePrice: number; stock: number }
      >,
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
  resolveItemName: vi.fn(
    (
      item: {
        productId?: string | null;
        productCatalogId?: string | null;
        productName?: string | null;
      },
      catalogPricingMap: Map<string, { name: string }>,
      pricingMap: Map<string, { name: string }>,
    ) => {
      if (typeof item.productName === "string" && item.productName.trim()) {
        return item.productName;
      }

      if (item.productCatalogId) {
        return catalogPricingMap.get(item.productCatalogId)?.name ?? null;
      }

      return pricingMap.get(item.productId ?? "")?.name ?? null;
    },
  ),
}));

describe("PrismaReportsAnalyticsQueryRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses selects and withdrawal aggregations for analytics", async () => {
    const prisma = {
      sale: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: "sale-1",
            clientId: "client-1",
            total: 100,
            createdAt: new Date("2026-04-24T10:00:00.000Z"),
            branch: { name: "Central" },
            items: [
              {
                productId: "product-1",
                productCatalogId: null,
                quantity: 2,
                subtotal: 100,
              },
            ],
          },
          {
            id: "sale-2",
            clientId: "client-1",
            total: 80,
            createdAt: new Date("2026-04-24T12:00:00.000Z"),
            branch: { name: "Central" },
            items: [
              {
                productId: "product-1",
                productCatalogId: null,
                quantity: 1,
                subtotal: 80,
              },
            ],
          },
        ]),
        count: vi.fn().mockResolvedValue(2),
      },
      quotation: {
        count: vi.fn().mockResolvedValue(4),
      },
      withdrawal: {
        aggregate: vi.fn().mockResolvedValue({
          _count: 2,
          _sum: { quantity: 5 },
        }),
        groupBy: vi.fn().mockResolvedValue([
          {
            reason: "uso interno",
            _sum: { quantity: 5 },
          },
        ]),
      },
    };

    getProductPricingMapMock.mockResolvedValue(
      new Map([
        ["product-1", { name: "Producto 1", purchasePrice: 30, stock: 10 }],
      ]),
    );
    getCatalogPricingMapMock.mockResolvedValue(new Map());

    const repository = new PrismaReportsAnalyticsQueryRepository(
      prisma as unknown as ReportsAnalyticsPrismaClient,
    );

    const analytics = await repository.getAnalytics({
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "branch-1",
    });

    expect(prisma.sale.findMany).toHaveBeenCalledWith({
      where: expect.any(Object),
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
    });
    expect(prisma.withdrawal.aggregate).toHaveBeenCalledWith({
      where: expect.any(Object),
      _count: true,
      _sum: {
        quantity: true,
      },
    });
    expect(prisma.withdrawal.groupBy).toHaveBeenCalledWith({
      by: ["reason"],
      where: expect.any(Object),
      _sum: {
        quantity: true,
      },
    });
    expect(analytics.customerRetention).toBe(100);
    expect(analytics.averageOrderValue).toBe(90);
    expect(analytics.conversionRate).toBe(50);
    expect(analytics.withdrawalStats).toEqual({
      total: 2,
      items: 5,
      byReason: [{ reason: "uso interno", quantity: 5 }],
    });
  });
});
