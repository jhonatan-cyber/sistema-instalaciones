import { beforeEach, describe, expect, it, vi } from "vitest"
import { exportInventoryReportExcel } from "./export-inventory-report-excel"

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
  totalProducts: 120,
  totalValue: 50000,
  totalSaleValue: 80000,
  potentialProfit: 30000,
  lowStockCount: 8,
  outOfStockCount: 3,
  productsByCategory: [
    { category: "Audio", count: 40, value: 20000, saleValue: 32000 },
    { category: "Accesorios", count: 80, value: 30000, saleValue: 48000 },
  ],
  productsByBranch: [
    { branch: "Sucursal Centro", count: 70, value: 30000 },
    { branch: "Sucursal Norte", count: 50, value: 20000 },
  ],
  lowStockProducts: [
    { name: "Audífonos BT", code: "AUD001", category: "Audio", branch: "Centro", stock: 2, minimumStock: 10, purchasePrice: 100, salePrice: 200 },
  ],
  outOfStockProducts: [
    { name: "Cable USB-C", code: "CAB001", category: "Accesorios", branch: "Norte", minimumStock: 5, purchasePrice: 20, salePrice: 50 },
  ],
  rotation: [
    { name: "Audífonos BT", code: "AUD001", category: "Audio", branch: "Centro", stock: 2, soldQty90d: 30, revenue90d: 6000, profit90d: 3000, purchasePrice: 100, salePrice: 200, marginPercent: 50 },
    { name: "Cable USB-C", code: "CAB001", category: "Accesorios", branch: "Norte", stock: 5, soldQty90d: 50, revenue90d: 2500, profit90d: 1500, purchasePrice: 20, salePrice: 50, marginPercent: 60 },
  ],
  profitability: [
    { name: "Audífonos BT", code: "AUD001", category: "Audio", branch: "Centro", stock: 2, purchasePrice: 100, salePrice: 200, marginPercent: 50, stockValue: 200, potentialRevenue: 400, potentialProfit: 200 },
  ],
  productList: [
    { name: "Audífonos BT", code: "AUD001", category: "Audio", branch: "Centro", stock: 2, minimumStock: 10, purchasePrice: 100, salePrice: 200, stockValue: 200, saleValue: 400, status: "bajo" },
    { name: "Cable USB-C", code: "CAB001", category: "Accesorios", branch: "Norte", stock: 0, minimumStock: 5, purchasePrice: 20, salePrice: 50, stockValue: 0, saleValue: 0, status: "agotado" },
    { name: "Parlante Mini", code: "PAR001", category: "Audio", branch: "Centro", stock: 15, minimumStock: 5, purchasePrice: 50, salePrice: 120, stockValue: 750, saleValue: 1800, status: "ok" },
  ],
}

const opts = {
  branchName: "Todas las sucursales",
  categoryName: "Todas las categorías",
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe("exportInventoryReportExcel", () => {
  beforeEach(() => {
    worksheetNames.length = 0
    worksheetRows.length = 0
    worksheetColumns.length = 0
    vi.clearAllMocks()
  })

  it("creates all 8 worksheets with correct names", async () => {
    await exportInventoryReportExcel(baseData, opts)

    expect(worksheetNames).toEqual([
      "Resumen",
      "Por Categoría",
      "Por Sucursal",
      "Rotación 90 días",
      "Stock Bajo",
      "Agotados",
      "Rentabilidad",
      "Listado Completo",
    ])
  })

  it("populates Resumen sheet with KPI rows", async () => {
    await exportInventoryReportExcel(baseData, opts)

    const summaryRows = worksheetRows[0]
    expect(summaryRows[0]).toEqual({ metric: "Reporte de Inventario", value: "" })
    expect(summaryRows[1]).toEqual({ metric: "Sucursal", value: "Todas las sucursales" })
    expect(summaryRows[2]).toEqual({ metric: "Categoría", value: "Todas las categorías" })

    const totalRow = summaryRows.find((r) => r.metric === "Total Productos")
    expect(totalRow?.value).toBe(120)

    const lowStockRow = summaryRows.find((r) => r.metric === "Stock Bajo")
    expect(lowStockRow?.value).toBe(8)

    const outOfStockRow = summaryRows.find((r) => r.metric === "Sin Stock")
    expect(outOfStockRow?.value).toBe(3)
  })

  it("calculates average margin correctly", async () => {
    await exportInventoryReportExcel(baseData, opts)

    const summaryRows = worksheetRows[0]
    const marginRow = summaryRows.find((r) => r.metric === "Margen Promedio")
    // (80000 - 50000) / 80000 = 37.5%
    expect(marginRow?.value).toBe("37.5%")
  })

  it("calculates investment/profit ratio", async () => {
    await exportInventoryReportExcel(baseData, opts)

    const summaryRows = worksheetRows[0]
    const ratioRow = summaryRows.find((r) => r.metric === "Ratio inversión/ganancia")
    // 50000 / (50000 + 30000) = 62.5% rounds to 63%, 30000 / 80000 = 37.5% rounds to 38%
    expect(ratioRow?.value).toContain("63%")
    expect(ratioRow?.value).toContain("38%")
  })

  it("hides ratio when totalValue + potentialProfit is 0", async () => {
    const zeroData = { ...baseData, totalValue: 0, potentialProfit: 0 }

    await exportInventoryReportExcel(zeroData, opts)

    const summaryRows = worksheetRows[0]
    const ratioRow = summaryRows.find((r) => r.metric === "Ratio inversión/ganancia")
    expect(ratioRow).toBeUndefined()
  })

  it("calculates category margins in Por Categoría sheet", async () => {
    await exportInventoryReportExcel(baseData, opts)

    const catRows = worksheetRows[1]
    // Audio: (32000 - 20000) / 32000 = 37.5%
    const audioRow = catRows.find((r) => r.category === "Audio")
    expect(audioRow?.profit).toBe(12000)
    expect(audioRow?.margin).toBe("37.5%")

    // Accesorios: (48000 - 30000) / 48000 = 37.5%
    const accRow = catRows.find((r) => r.category === "Accesorios")
    expect(accRow?.margin).toBe("37.5%")
  })

  it("populates rotation sheet with correct margin", async () => {
    await exportInventoryReportExcel(baseData, opts)

    const rotRows = worksheetRows[3]
    const audRot = rotRows.find((r) => r.name === "Audífonos BT")
    expect(audRot?.sold).toBe(30)
    expect(audRot?.revenue).toBe(6000)
    expect(audRot?.profit).toBe(3000)
    expect(audRot?.margin).toBe("50%")
  })

  it("calculates deficit for low stock products", async () => {
    await exportInventoryReportExcel(baseData, opts)

    const lowRows = worksheetRows[4]
    expect(lowRows).toHaveLength(1)
    expect(lowRows[0].deficit).toBe(8) // minimumStock(10) - stock(2)
  })

  it("maps status to Spanish labels in product list", async () => {
    await exportInventoryReportExcel(baseData, opts)

    const listRows = worksheetRows[7]
    const bajoRow = listRows.find((r) => r.code === "AUD001")
    expect(bajoRow?.status).toBe("Stock bajo")

    const agotadoRow = listRows.find((r) => r.code === "CAB001")
    expect(agotadoRow?.status).toBe("Agotado")

    const okRow = listRows.find((r) => r.code === "PAR001")
    expect(okRow?.status).toBe("OK")
  })

  it("skips empty sheets when data arrays are empty", async () => {
    const emptyData = {
      ...baseData,
      productsByCategory: [],
      productsByBranch: [],
      lowStockProducts: [],
      outOfStockProducts: [],
      rotation: [],
      profitability: [],
      productList: [],
    }

    await exportInventoryReportExcel(emptyData, opts)

    // Only Resumen should be created
    expect(worksheetNames).toEqual(["Resumen"])
  })

  it("calls saveAs with correct filename pattern", async () => {
    const { saveAs } = await import("file-saver")
    await exportInventoryReportExcel(baseData, opts)

    expect(saveAs).toHaveBeenCalledWith(
      expect.any(Blob),
      expect.stringMatching(/^reporte-inventario-\d{4}-\d{2}-\d{2}\.xlsx$/),
    )
  })

  it("writes correct MIME type blob", async () => {
    const { saveAs } = await import("file-saver")
    await exportInventoryReportExcel(baseData, opts)

    const mockSaveAs = vi.mocked(saveAs)
    const blob = mockSaveAs.mock.calls[0][0] as Blob
    expect(blob.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
  })

  it("handles empty profitability array gracefully", async () => {
    const noProfitData = { ...baseData, profitability: [] }

    await exportInventoryReportExcel(noProfitData, opts)

    // Rentabilidad sheet should not be created
    expect(worksheetNames).not.toContain("Rentabilidad")
    // But all other sheets should still exist
    expect(worksheetNames).toContain("Resumen")
    expect(worksheetNames).toContain("Listado Completo")
  })
})
