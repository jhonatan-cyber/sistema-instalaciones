import { beforeEach, describe, expect, it, vi } from "vitest"

const getDashboardChartsWithPrismaMock = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}))

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: vi.fn(async () => ({ userId: "user-1" })),
  isPermissionError: vi.fn(() => false),
}))

vi.mock("@/modules/reports/interface/api/get-dashboard-charts", () => ({
  getDashboardChartsWithPrisma: getDashboardChartsWithPrismaMock,
}))

describe("/api/dashboard/charts", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("returns dashboard charts through the adapter", async () => {
    getDashboardChartsWithPrismaMock.mockResolvedValueOnce({
      salesByDay: [{ date: "2026-04-24", total: 100 }],
      topProducts: [{ name: "Producto 1", quantity: 2, total: 100 }],
      salesByCategory: [{ category: "Alarmas", total: 100 }],
      paymentMethods: [{ method: "efectivo", count: 1 }],
    })

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/dashboard/charts?period=30days") as any,
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      salesByDay: [{ date: "2026-04-24", total: 100 }],
      topProducts: [{ name: "Producto 1", quantity: 2, total: 100 }],
      salesByCategory: [{ category: "Alarmas", total: 100 }],
      paymentMethods: [{ method: "efectivo", count: 1 }],
    })
    expect(getDashboardChartsWithPrismaMock).toHaveBeenCalledWith(expect.any(Object), {
      period: "30days",
    })
  })
})
