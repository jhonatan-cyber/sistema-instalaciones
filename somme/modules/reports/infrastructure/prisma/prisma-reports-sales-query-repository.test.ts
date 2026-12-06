import { beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaReportsSalesQueryRepository } from "./prisma-reports-sales-query-repository";

type ReportsSalesPrismaClient = ConstructorParameters<
  typeof PrismaReportsSalesQueryRepository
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
      catalogPricingMap: Map<string, { name: string; purchasePrice: number }>,
      pricingMap: Map<string, { name: string; purchasePrice: number }>,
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
      catalogPricingMap: Map<string, { name: string; purchasePrice: number }>,
      pricingMap: Map<string, { name: string; purchasePrice: number }>,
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

describe("PrismaReportsSalesQueryRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reuses pricing maps and batches branch lookups", async () => {
    const prisma = {
      sale: {
        aggregate: vi.fn().mockResolvedValue({
          _sum: { total: 100 },
          _count: 2,
        }),
        count: vi.fn().mockResolvedValue(1),
        findMany: vi
          .fn()
          .mockResolvedValueOnce([
            { clientId: "client-1" },
            { clientId: "client-2" },
          ])
          .mockResolvedValueOnce([
            { date: new Date("2026-04-24T10:00:00.000Z"), total: 60 },
            { date: new Date("2026-04-24T12:00:00.000Z"), total: 40 },
          ])
          .mockResolvedValueOnce([
            { paymentMethod: "efectivo", payments: null, total: 100 },
          ])
          .mockResolvedValueOnce([
            {
              id: "sale-1",
              date: new Date("2026-04-24T10:00:00.000Z"),
              clientName: "Juan",
              total: 100,
              subtotal: 100,
              discount: 0,
              paymentMethod: "efectivo",
              payments: null,
              branch: { name: "Central" },
              seller: { firstName: "Ana", lastName: "Perez" },
              items: [
                {
                  quantity: 2,
                  price: 50,
                  subtotal: 100,
                  unitCost: null,
                  productId: "product-1",
                  productCatalogId: null,
                  product: { name: "Producto 1" },
                },
              ],
            },
          ])
          .mockResolvedValueOnce([{ clientId: "client-prev-1" }]),
        groupBy: vi.fn().mockResolvedValueOnce([
          {
            branchId: "branch-1",
            _sum: { total: 100 },
            _count: 2,
          },
        ]),
      },
      saleItem: {
        aggregate: vi.fn().mockResolvedValue({
          _sum: { quantity: 3 },
        }),
        groupBy: vi.fn().mockResolvedValue([
          {
            productId: "product-1",
            productCatalogId: null,
            _sum: { quantity: 3, subtotal: 100 },
          },
        ]),
        findMany: vi.fn().mockResolvedValue([
          {
            quantity: 3,
            subtotal: 100,
            unitCost: null,
            productId: "product-1",
            productCatalogId: null,
          },
        ]),
      },
      branch: {
        findMany: vi
          .fn()
          .mockResolvedValue([{ id: "branch-1", name: "Central" }]),
      },
    };

    getProductPricingMapMock.mockResolvedValue(
      new Map([["product-1", { name: "Producto 1", purchasePrice: 20 }]]),
    );
    getCatalogPricingMapMock.mockResolvedValue(new Map());

    const repository = new PrismaReportsSalesQueryRepository(
      prisma as unknown as ReportsSalesPrismaClient,
    );

    const report = await repository.getReport({
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "all",
      compare: true,
      compareStartDate: "2026-03-01",
      compareEndDate: "2026-03-31",
    });

    expect(getProductPricingMapMock).toHaveBeenCalledTimes(1);
    expect(getCatalogPricingMapMock).toHaveBeenCalledTimes(1);
    expect(prisma.branch.findMany).toHaveBeenCalledWith({
      where: {
        id: {
          in: ["branch-1"],
        },
      },
      select: {
        id: true,
        name: true,
      },
    });
    expect(report.salesByBranch).toEqual([
      { branch: "Central", total: 100, count: 2 },
    ]);
    expect(report.salesByPaymentMethod).toEqual([
      { method: "efectivo", total: 100, count: 1, percentage: 100 },
    ]);
    expect(report.salesList[0].payments).toBeUndefined();
    expect(report.totalInvestment).toBe(60);
    expect(report.totalProfit).toBe(40);
    const expectedFirstHour = `${new Date("2026-04-24T10:00:00.000Z")
      .getHours()
      .toString()
      .padStart(2, "0")}:00`;
    const expectedSecondHour = `${new Date("2026-04-24T12:00:00.000Z")
      .getHours()
      .toString()
      .padStart(2, "0")}:00`;

    expect(report.salesByHour).toEqual([
      { hour: expectedFirstHour, total: 60, orders: 1 },
      { hour: expectedSecondHour, total: 40, orders: 1 },
    ]);
  });

  it("mantiene la utilidad historica congelada aunque cambie el precio de compra", async () => {
    const prisma = {
      sale: {
        aggregate: vi
          .fn()
          .mockResolvedValue({ _sum: { total: 100 }, _count: 1 }),
        count: vi.fn().mockResolvedValue(0),
        findMany: vi
          .fn()
          .mockResolvedValueOnce([]) // uniqueCustomers
          .mockResolvedValueOnce([
            { date: new Date("2026-04-24T10:00:00.000Z"), total: 100 },
          ]) // salesTimeline
          .mockResolvedValueOnce([
            { paymentMethod: "efectivo", payments: null, total: 100 },
          ])
          .mockResolvedValueOnce([
            {
              id: "sale-1",
              date: new Date("2026-04-24T10:00:00.000Z"),
              clientName: "Juan",
              total: 100,
              subtotal: 100,
              discount: 0,
              paymentMethod: "efectivo",
              payments: null,
              branch: { name: "Central" },
              seller: { firstName: "Ana", lastName: "Perez" },
              items: [
                {
                  quantity: 2,
                  price: 50,
                  subtotal: 100,
                  unitCost: 15,
                  productId: "product-1",
                  productCatalogId: null,
                  product: { name: "Producto 1" },
                },
              ],
            },
          ]),
        groupBy: vi.fn().mockResolvedValue([]),
      },
      saleItem: {
        aggregate: vi.fn().mockResolvedValue({ _sum: { quantity: 2 } }),
        findMany: vi.fn().mockResolvedValue([
          {
            quantity: 2,
            subtotal: 100,
            unitCost: 15,
            productId: "product-1",
            productCatalogId: null,
          },
        ]),
      },
      branch: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    };

    // El precio de compra vigente subio a 90, pero la venta se hizo con costo 15.
    getProductPricingMapMock.mockResolvedValue(
      new Map([["product-1", { name: "Producto 1", purchasePrice: 90 }]]),
    );
    getCatalogPricingMapMock.mockResolvedValue(new Map());

    const repository = new PrismaReportsSalesQueryRepository(
      prisma as unknown as ReportsSalesPrismaClient,
    );

    const report = await repository.getReport({
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "all",
    });

    expect(report.totalSales).toBe(100);
    expect(report.totalInvestment).toBe(30);
    expect(report.totalProfit).toBe(70);
    expect(report.profitMargin).toBe(70);
    expect(report.salesList[0].investment).toBe(30);
    expect(report.salesList[0].profit).toBe(70);
    expect(report.topProducts[0].investment).toBe(30);
  });

  it("reparte ventas con pago dividido entre sus métodos en el reporte", async () => {
    const prisma = {
      sale: {
        aggregate: vi.fn().mockResolvedValue({
          _sum: { total: 100 },
          _count: 1,
        }),
        count: vi.fn().mockResolvedValue(0),
        findMany: vi
          .fn()
          .mockResolvedValueOnce([]) // uniqueCustomers
          .mockResolvedValueOnce([]) // salesTimeline
          .mockResolvedValueOnce([
            {
              paymentMethod: "mixto",
              payments: [
                { method: "efectivo", amount: 25 },
                { method: "qr", amount: 15 },
              ],
              total: 40,
            },
            { paymentMethod: "efectivo", payments: null, total: 60 },
          ])
          .mockResolvedValueOnce([]), // salesList
        groupBy: vi.fn().mockResolvedValue([]),
      },
      saleItem: {
        aggregate: vi.fn().mockResolvedValue({ _sum: { quantity: 0 } }),
        groupBy: vi.fn().mockResolvedValue([]),
        findMany: vi.fn().mockResolvedValue([]),
      },
      branch: {
        findMany: vi.fn().mockResolvedValue([]),
      },
    };

    getProductPricingMapMock.mockResolvedValue(new Map());
    getCatalogPricingMapMock.mockResolvedValue(new Map());

    const repository = new PrismaReportsSalesQueryRepository(
      prisma as unknown as ReportsSalesPrismaClient,
    );

    const report = await repository.getReport({
      startDate: "2026-04-01",
      endDate: "2026-04-24",
      branchId: "all",
    });

    expect(report.salesByPaymentMethod).toEqual([
      { method: "efectivo", total: 85, count: 2, percentage: 85 },
      { method: "qr", total: 15, count: 1, percentage: 15 },
    ]);
  });
});
