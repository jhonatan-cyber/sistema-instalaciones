import { beforeEach, describe, expect, it, vi } from "vitest"
import { exportSalesReportExcel } from "./export-sales-report-excel"

// ── Mocks ───────────────────────────────────────────────────────────────────

const worksheetRows: Array<Record<string, unknown>>[] = []
const worksheetNames: string[] = []
const worksheetColumns: Record<string, unknown>[][] = []

vi.mock("exceljs", () => {
  class MockWorksheet {
    columns: unknown[] = []
    private rows: Array<Record<string, unknown>> = []

    addRow(data: Record<string, unknown>) {
      this.rows.push(data)
      return data
    }

    getRow(n: number) {
      // Return a minimal mock for header styling tests
      return {
        eachCell: vi.fn(),
        fill: undefined,
      }
    }
  }

  class MockWorkbook {
    creator = ""
    created: Date | undefined
    private sheets: MockWorksheet[] = []

    addWorksheet(name: string) {
      worksheetNames.push(name)
      const ws = new MockWorksheet()
      this.sheets.push(ws)
      worksheetColumns.push([])
      worksheetRows.push([])
      const origAddRow = ws.addRow.bind(ws)
      ws.addRow = (data: Record<string, unknown>) => {
        worksheetRows[worksheetRows.length - 1].push(data)
        return origAddRow(data)
      }
      Object.defineProperty(ws, "columns", {
        get() { return worksheetColumns[worksheetColumns.length - 1] },
        set(v: unknown[]) { worksheetColumns[worksheetColumns.length - 1] = v as Record<string, unknown>[] },
      })
      return ws
    }

    xlsx = {
      writeBuffer: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
    }
  }

  return { Workbook: MockWorkbook }
})

vi.mock("file-saver", () => ({ saveAs: vi.fn() }))

// ── Test data ───────────────────────────────────────────────────────────────

const baseData = {
  totalSales: 12500,
  totalOrders: 42,
  averageTicket: 297.6,
  totalCustomers: 31,
  totalItems: 88,
  cancelledSales: 2,
  totalInvestment: 8000,
  totalProfit: 4500,
  profitMargin: 36,
  salesByDay: [
    { date: "2026-08-01", total: 1500, orders: 5 },
    { date: "2026-08-02", total: 2000, orders: 7 },
  ],
  topProducts: [
    { name: "Audífonos BT", quantity: 20, total: 4000, investment: 2000, profit: 2000 },
    { name: "Cable USB-C", quantity: 35, total: 1750, investment: 700, profit: 1050 },
  ],
  salesByBranch: [
    { branch: "Sucursal Centro", total: 8000, count: 25 },
    { branch: "Sucursal Norte", total: 4500, count: 17 },
  ],
  salesByPaymentMethod: [
    { method: "efectivo", total: 8000, count: 30, percentage: 64 },
    { method: "qr", total: 4500, count: 15, percentage: 36 },
  ],
  salesByHour: [{ hour: "12:00", total: 2000, orders: 8 }],
  salesList: [
    {
      id: "V001",
      date: "2026-08-01T10:00:00",
      client: "Juan Pérez",
      seller: "Ana García",
      branch: "Centro",
      paymentMethod: "efectivo",
      products: "Audífonos BT x2",
      subtotal: 400,
      discount: 0,
      total: 400,
      investment: 200,
      profit: 200,
    },
    {
      id: "V002",
      date: "2026-08-01T14:30:00",
      client: "María López",
      seller: "Carlos Ruiz",
      branch: "Norte",
      paymentMethod: "mixto",
      payments: [
        { method: "efectivo", amount: 150 },
        { method: "transferencia", amount: 100 },
      ],
      products: "Cable USB-C x5",
      subtotal: 250,
      discount: 0,
      total: 250,
      investment: 100,
      profit: 150,
    },
  ],
}

const opts = {
  startDate: "2026-08-01",
  endDate: "2026-08-31",
  branchName: "Todas las sucursales",
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe("exportSalesReportExcel", () => {
  beforeEach(() => {
    worksheetNames.length = 0
    worksheetRows.length = 0
    worksheetColumns.length = 0
    vi.clearAllMocks()
  })

  it("creates all 6 worksheets with correct names", async () => {
    await exportSalesReportExcel(baseData, opts)

    expect(worksheetNames).toEqual([
      "Resumen",
      "Ventas Diarias",
      "Top Productos",
      "Métodos de Pago",
      "Por Sucursal",
      "Listado de Ventas",
    ])
  })

  it("populates Resumen sheet with KPI rows", async () => {
    await exportSalesReportExcel(baseData, opts)

    const summaryRows = worksheetRows[0]
    // First rows are metadata
    expect(summaryRows[0]).toEqual({ metric: "Reporte de Ventas", value: "" })
    expect(summaryRows[1]).toEqual({ metric: "Período", value: "2026-08-01 → 2026-08-31" })
    expect(summaryRows[2]).toEqual({ metric: "Sucursal", value: "Todas las sucursales" })

    // KPI rows
    const metricRow = summaryRows.find((r) => r.metric === "Total Ventas")
    expect(metricRow).toBeDefined()

    const ordersRow = summaryRows.find((r) => r.metric === "Total Órdenes")
    expect(ordersRow?.value).toBe(42)

    const marginRow = summaryRows.find((r) => r.metric === "Margen")
    expect(marginRow?.value).toBe("36.0%")
  })

  it("calculates success rate correctly", async () => {
    await exportSalesReportExcel(baseData, opts)

    const summaryRows = worksheetRows[0]
    const successRow = summaryRows.find((r) => r.metric === "Tasa de Éxito")
    // 42 / (42 + 2) = 95.5%
    expect(successRow?.value).toBe("95.5%")
  })

  it("adds comparison rows when comparison data exists", async () => {
    const dataWithComparison = {
      ...baseData,
      comparison: {
        totalSales: 10000,
        totalOrders: 35,
        averageTicket: 285.7,
        totalCustomers: 28,
      },
    }

    await exportSalesReportExcel(dataWithComparison, opts)

    const summaryRows = worksheetRows[0]
    const compHeader = summaryRows.find((r) => r.metric === "— Comparación —")
    expect(compHeader).toBeDefined()

    const prevSales = summaryRows.find((r) => r.metric === "Ventas período anterior")
    expect(prevSales).toBeDefined()

    const changeRow = summaryRows.find((r) => r.metric === "Variación ventas")
    // (12500 - 10000) / 10000 = 25%
    expect(changeRow?.value).toBe("+25.0%")
  })

  it("shows negative variation when sales decrease", async () => {
    const dataDecreased = {
      ...baseData,
      comparison: { totalSales: 15000, totalOrders: 50, averageTicket: 300, totalCustomers: 35 },
    }

    await exportSalesReportExcel(dataDecreased, opts)

    const summaryRows = worksheetRows[0]
    const changeRow = summaryRows.find((r) => r.metric === "Variación ventas")
    // (12500 - 15000) / 15000 = -16.7%
    expect(changeRow?.value).toBe("-16.7%")
  })

  it("populates daily sales with correct totals", async () => {
    await exportSalesReportExcel(baseData, opts)

    const dailyRows = worksheetRows[1]
    // Two data rows + one total row
    expect(dailyRows).toHaveLength(3)

    const totalRow = dailyRows[dailyRows.length - 1]
    expect(totalRow.date).toBe("TOTAL")
    expect(totalRow.orders).toBe(12) // 5 + 7
    expect(totalRow.total).toBe(3500) // 1500 + 2000
  })

  it("calculates product margins in Top Productos", async () => {
    await exportSalesReportExcel(baseData, opts)

    const productRows = worksheetRows[2]
    // Audífonos: profit/total = 2000/4000 = 50%
    const audRow = productRows.find((r) => r.name === "Audífonos BT")
    expect(audRow?.margin).toBe("50.0%")

    // Cable: 1050/1750 = 60%
    const cableRow = productRows.find((r) => r.name === "Cable USB-C")
    expect(cableRow?.margin).toBe("60.0%")
  })

  it("uses formatPaymentLabel for payment methods", async () => {
    await exportSalesReportExcel(baseData, opts)

    const paymentRows = worksheetRows[3]
    expect(paymentRows[0].method).toBe("Efectivo") // capitalized by formatPaymentLabel
    expect(paymentRows[1].method).toBe("QR")
  })

  it("falls back to branchName when salesByBranch is empty", async () => {
    const dataNoBranch = { ...baseData, salesByBranch: [] }

    await exportSalesReportExcel(dataNoBranch, opts)

    const branchRows = worksheetRows[4]
    expect(branchRows).toHaveLength(1)
    expect(branchRows[0].branch).toBe("Todas las sucursales")
    expect(branchRows[0].total).toBe(12500)
  })

  it("formats mixed payment correctly in sales list", async () => {
    await exportSalesReportExcel(baseData, opts)

    const listRows = worksheetRows[5]
    const mixedSale = listRows.find((r) => r.id === "V002")
    expect(mixedSale?.payment).toContain("Mixto")
    expect(mixedSale?.payment).toContain("Efectivo")
    expect(mixedSale?.payment).toContain("Transferencia")
  })

  it("uses formatPaymentLabel for single-payment sales", async () => {
    await exportSalesReportExcel(baseData, opts)

    const listRows = worksheetRows[5]
    const singleSale = listRows.find((r) => r.id === "V001")
    expect(singleSale?.payment).toBe("Efectivo")
  })

  it("skips empty sheets when data arrays are empty", async () => {
    const emptyData = {
      ...baseData,
      salesByDay: [],
      topProducts: [],
      salesByPaymentMethod: [],
      salesList: [],
    }

    await exportSalesReportExcel(emptyData, opts)

    // Should only create Resumen and Por Sucursal
    expect(worksheetNames).toContain("Resumen")
    expect(worksheetNames).toContain("Por Sucursal")
    expect(worksheetNames).not.toContain("Ventas Diarias")
    expect(worksheetNames).not.toContain("Top Productos")
    expect(worksheetNames).not.toContain("Métodos de Pago")
    expect(worksheetNames).not.toContain("Listado de Ventas")
  })

  it("calls saveAs with correct filename", async () => {
    const { saveAs } = await import("file-saver")
    await exportSalesReportExcel(baseData, opts)

    expect(saveAs).toHaveBeenCalledWith(
      expect.any(Blob),
      "reporte-ventas-2026-08-01-2026-08-31.xlsx",
    )
  })

  it("writes correct MIME type blob", async () => {
    const { saveAs } = await import("file-saver")
    await exportSalesReportExcel(baseData, opts)

    const mockSaveAs = vi.mocked(saveAs)
    const blob = mockSaveAs.mock.calls[0][0] as Blob
    expect(blob.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
  })
})
