import { describe, expect, it } from "vitest"
import {
  presentAdaptiveDashboard,
  presentDashboardCharts,
  presentDashboardStats,
  presentReportsInventory,
} from "./reports-presenters"

describe("reports presenters", () => {
  it("normalizes and sorts dashboard charts", () => {
    const result = presentDashboardCharts({
      salesByDay: [
        { date: "2026-04-03", total: 30 },
        { date: "2026-04-01", total: Number.NaN },
      ],
      salesByCategory: [
        { category: "", total: 15 },
        { category: "Audio", total: 20 },
      ],
      paymentMethods: [
        { method: "transferencia", count: 1 },
        { method: "", count: Infinity },
      ],
      topProducts: [{ name: "", quantity: 2, total: 99 }],
    })

    expect(result.salesByDay).toEqual([
      { date: "2026-04-01", total: 0 },
      { date: "2026-04-03", total: 30 },
    ])
    expect(result.salesByCategory[1]).toEqual({ category: "Sin categoria", total: 15 })
    expect(result.paymentMethods[0]).toEqual({ method: "efectivo", count: 0, total: 0 })
    expect(result.topProducts[0]).toEqual({ name: "Desconocido", quantity: 2, total: 99 })
  })

  it("normalizes inventory fallback labels", () => {
    const result = presentReportsInventory({
      totalProducts: 1,
      productsByCategory: [{ category: "", count: 1, value: 10, saleValue: 15 }],
      productsByBranch: [],
      lowStockProducts: [],
      outOfStockProducts: [],
      rotation: [],
      productList: [],
    })

    expect(result.productsByCategory).toEqual([
      { category: "Sin categoria", count: 1, value: 10, saleValue: 15 },
    ])
  })

  it("sorts adaptive dashboard modules and normalizes numeric noise", () => {
    const result = presentAdaptiveDashboard({
      sales: { todayTotal: Number.NaN, monthCount: 4 },
      cash: { balance: Infinity, openBoxes: 2 },
    })

    expect(Object.keys(result)).toEqual(["cash", "sales"])
    expect(result).toEqual({
      cash: { balance: 0, openBoxes: 2 },
      sales: { todayTotal: 0, monthCount: 4 },
    })
  })

  it("normalizes dashboard stats payload", () => {
    const result = presentDashboardStats({
      todaySalesTotal: Number.NaN,
      todaySalesCount: 2,
      salesByBranch: [
        {
          branch: "",
          total: 90,
          count: 2,
        },
      ],
      totalProducts: 12,
      lowStockCount: 3,
      pendingCommissionsTotal: Infinity,
      pendingCommissionsCount: 1,
      recentSales: [
        {
          id: "sale-1",
          clientName: "",
          sellerName: "",
          paymentMethod: "",
          total: 90,
        },
      ],
      lowStockProducts: [
        {
          id: "catalog-1",
          code: "",
          name: "",
          category: "",
          supplierName: "",
          stock: 1,
        },
      ],
      operationalAlerts: [
        {
          id: "alert-1",
          severity: "urgent",
          title: "",
          description: "",
          href: "",
          metric: Number.NaN,
        },
      ],
    })

    expect(result.todaySalesTotal).toBe(0)
    expect(result.pendingCommissionsTotal).toBe(0)
    expect(result.salesByBranch[0]).toEqual({
      branch: "Sin sucursal",
      total: 90,
      count: 2,
    })
    expect(result.recentSales[0]).toMatchObject({
      clientName: "Cliente no encontrado",
      sellerName: "Vendedor no encontrado",
      paymentMethod: "efectivo",
      total: 90,
      payments: [],
    })
    expect(result.lowStockProducts[0]).toMatchObject({
      code: "-",
      name: "Desconocido",
      category: "Sin categoria",
      supplierName: "Sin sucursal",
    })
    expect(result.operationalAlerts[0]).toMatchObject({
      severity: "info",
      metric: 0,
    })
  })

  it("normaliza los payments de ventas recientes en el dashboard", () => {
    const result = presentDashboardStats({
      todaySalesTotal: 1,
      todaySalesCount: 1,
      totalProducts: 1,
      lowStockCount: 0,
      pendingCommissionsTotal: 0,
      pendingCommissionsCount: 0,
      recentSales: [
        {
          id: "sale-split",
          paymentMethod: "mixto",
          payments: [
            { method: "efectivo", amount: 25 },
            { method: "qr", amount: 15 },
          ],
          total: 40,
        },
      ],
      lowStockProducts: [],
      operationalAlerts: [],
    })

    expect(result.recentSales[0].payments).toEqual([
      { method: "efectivo", amount: 25 },
      { method: "qr", amount: 15 },
    ])
  })
})
