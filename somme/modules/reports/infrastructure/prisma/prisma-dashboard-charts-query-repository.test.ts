import { beforeEach, describe, expect, it, vi } from "vitest"
import { PrismaDashboardChartsQueryRepository } from "./prisma-dashboard-charts-query-repository"

type DashboardChartsPrismaClient = ConstructorParameters<
  typeof PrismaDashboardChartsQueryRepository
>[0]

function makePrisma(sales: Array<Record<string, unknown>> = []) {
  const prisma = {
    sale: {
      findMany: vi.fn().mockResolvedValue(sales),
    },
    saleItem: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  }
  return prisma as unknown as DashboardChartsPrismaClient
}

const baseSale = {
  date: new Date("2026-08-01T10:00:00.000Z"),
  total: 40,
  paymentMethod: "efectivo",
  payments: null,
}

describe("PrismaDashboardChartsQueryRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("cuenta ventas por método sin bucket mixto", async () => {
    const prisma = makePrisma([
      baseSale,
      { ...baseSale, total: 15, paymentMethod: "qr", payments: null },
    ])

    const repository = new PrismaDashboardChartsQueryRepository(prisma)
    const charts = await repository.getCharts({ period: "7days" })

    expect(charts.paymentMethods).toEqual([
      { method: "efectivo", count: 1, total: 40 },
      { method: "qr", count: 1, total: 15 },
    ])
    expect(prisma.sale.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          payments: true,
        }),
      }),
    )
  })

  it("reparte ventas con pago dividido entre sus métodos en el conteo", async () => {
    const prisma = makePrisma([
      {
        ...baseSale,
        total: 100,
        paymentMethod: "mixto",
        payments: [
          { method: "efectivo", amount: 40 },
          { method: "qr", amount: 60 },
        ],
      },
      { ...baseSale, total: 10, paymentMethod: "efectivo", payments: null },
      { ...baseSale, total: 5, paymentMethod: "tarjeta", payments: null },
    ])

    const repository = new PrismaDashboardChartsQueryRepository(prisma)
    const charts = await repository.getCharts({ period: "7days" })

    // La venta mixta cuenta 1 en efectivo y 1 en qr; sin bucket "mixto",
    // y cada método suma SOLO su monto
    expect(charts.paymentMethods).toEqual([
      { method: "efectivo", count: 2, total: 50 },
      { method: "qr", count: 1, total: 60 },
      { method: "tarjeta", count: 1, total: 5 },
    ])
  })

  it("mantiene el reparto legacy cuando no hay payments", async () => {
    const prisma = makePrisma([
      { ...baseSale, paymentMethod: "transferencia", payments: null },
    ])

    const repository = new PrismaDashboardChartsQueryRepository(prisma)
    const charts = await repository.getCharts({ period: "30days" })

    expect(charts.paymentMethods).toEqual([
      { method: "transferencia", count: 1, total: 40 },
    ])
  })
})
