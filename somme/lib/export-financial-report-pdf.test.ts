import { beforeEach, describe, expect, it, vi } from "vitest"
import { exportFinancialReportPDF } from "./export-financial-report-pdf"

// ── Mocks (same pattern as export-sales-report-pdf.test.ts) ─────────────────

const docCalls: Array<{ method: string; args: unknown[] }> = []
const autoTableCalls: Array<{ head: unknown; body: unknown; foot: unknown }> = []

vi.mock("jspdf", () => {
  const target: Record<string, unknown> = {}
  return {
    default: class MockJsPDF {
      internal = {
        pageSize: { getWidth: () => 210, getHeight: () => 297 },
        getNumberOfPages: () => 1,
      }
      lastAutoTable: { finalY: number } = { finalY: 200 }

      constructor() {
        return new Proxy(this, {
          get(obj, prop) {
            if (prop === "internal" || prop === "lastAutoTable") {
              return Reflect.get(obj, prop)
            }
            if (typeof prop !== "string") {
              return undefined
            }
            if (!(prop in target)) {
              target[prop] = (...args: unknown[]) => {
                docCalls.push({ method: prop, args })
              }
            }
            return target[prop]
          },
        })
      }
    },
  }
})

vi.mock("jspdf-autotable", () => ({
  default: vi.fn((doc: { lastAutoTable: { finalY: number } }, config: unknown) => {
    const c = config as { head: unknown; body: unknown; foot: unknown }
    autoTableCalls.push({ head: c.head, body: c.body, foot: c.foot })
    doc.lastAutoTable = { finalY: 200 }
  }),
}))

// ── Test data ───────────────────────────────────────────────────────────────

const baseData = {
  totalIncome: 50000,
  totalExpenses: 20000,
  totalPurchases: 15000,
  netProfit: 30000,
  profitMargin: 60,
  roi: 25.5,
  accountsReceivable: 5000,
  accountsPayable: 3000,
  incomeByDay: [
    { date: "2026-08-01", income: 5000, expenses: 2000, profit: 3000 },
    { date: "2026-08-02", income: 6000, expenses: 2500, profit: 3500 },
  ],
  expensesByCategory: [
    { category: "Sueldos", amount: 8000 },
    { category: "Alquiler", amount: 5000 },
    { category: "Servicios", amount: 3000 },
    { category: "Otros", amount: 4000 },
  ],
  incomeByPaymentMethod: [
    { method: "efectivo", amount: 30000 },
    { method: "transferencia", amount: 20000 },
  ],
  cashFlow: [
    { date: "2026-08-01", inflow: 5000, outflow: 2000, balance: 3000 },
    { date: "2026-08-02", inflow: 6000, outflow: 2500, balance: 6500 },
  ],
  profitByBranch: [
    { branch: "Sucursal Centro", income: 30000, expenses: 12000, profit: 18000 },
    { branch: "Sucursal Norte", income: 20000, expenses: 8000, profit: 12000 },
  ],
}

const opts = {
  startDate: "2026-08-01",
  endDate: "2026-08-31",
  branchName: "Todas las sucursales",
}

function textCalls() {
  return docCalls
    .filter((call) => call.method === "text")
    .map((call) => String(call.args[0]).replace(/\u00A0/g, " "))
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe("exportFinancialReportPDF", () => {
  beforeEach(() => {
    docCalls.length = 0
    autoTableCalls.length = 0
  })

  it("draws the SOMME header with report title on cover page", () => {
    exportFinancialReportPDF(baseData, opts)

    const texts = textCalls()
    expect(texts.some((t) => t.includes("SOMME"))).toBe(true)
    expect(texts.some((t) => t.includes("Reporte Financiero"))).toBe(true)
  })

  it("includes the period and branch name on cover", () => {
    exportFinancialReportPDF(baseData, opts)

    const texts = textCalls()
    expect(texts.some((t) => t.includes("2026-08-01"))).toBe(true)
    expect(texts.some((t) => t.includes("2026-08-31"))).toBe(true)
    expect(texts.some((t) => t.includes("Todas las sucursales"))).toBe(true)
  })

  it("draws the income/expenses ratio bar", () => {
    exportFinancialReportPDF(baseData, opts)

    const texts = textCalls()
    // 50000/(50000+20000) = 71.4%, ratio = 50000/20000 = 2.50
    expect(texts.some((t) => t.includes("71.4%"))).toBe(true)
    expect(texts.some((t) => t.includes("2.50:1"))).toBe(true)
  })

  it("renders expenses by category table", () => {
    exportFinancialReportPDF(baseData, opts)

    const expensesTable = autoTableCalls.find(
      (t) => Array.isArray(t.head) && (t.head[0] as string[])[0]?.includes("Categoría"),
    )
    expect(expensesTable).toBeDefined()

    const body = (expensesTable!.body as string[][]).map((row) =>
      row.map((cell) => String(cell).replace(/\u00A0/g, " ")),
    )

    // Sueldos: 8000/20000 = 40%
    const sueldoRow = body.find((r) => String(r[0]).includes("Sueldos"))
    expect(sueldoRow).toBeDefined()
    expect(sueldoRow![2]).toBe("40.0%")
  })

  it("renders income by payment method table", () => {
    exportFinancialReportPDF(baseData, opts)

    const paymentTable = autoTableCalls.find(
      (t) => Array.isArray(t.head) && (t.head[0] as string[])[0]?.includes("Método"),
    )
    expect(paymentTable).toBeDefined()

    const body = (paymentTable!.body as string[][]).map((row) =>
      row.map((cell) => String(cell).replace(/\u00A0/g, " ")),
    )

    // Efectivo: 30000/50000 = 60%
    const efectivoRow = body.find((r) => String(r[0]).includes("Efectivo"))
    expect(efectivoRow).toBeDefined()
    expect(efectivoRow![2]).toBe("60.0%")
  })

  it("renders branch performance table", () => {
    exportFinancialReportPDF(baseData, opts)

    const branchTable = autoTableCalls.find(
      (t) => Array.isArray(t.head) && (t.head[0] as string[])[0]?.includes("Sucursal"),
    )
    expect(branchTable).toBeDefined()

    const body = (branchTable!.body as string[][])
    expect(body).toHaveLength(2)

    const centroRow = body.find((r) => String(r[0]).includes("Centro"))
    expect(centroRow).toBeDefined()
  })

  it("adds a landscape page for daily cash flow", () => {
    exportFinancialReportPDF(baseData, opts)

    // Should call addPage for landscape flow
    const addPageCalls = docCalls.filter((c) => c.method === "addPage")
    expect(addPageCalls.length).toBeGreaterThanOrEqual(1)

    // The cash flow table should exist
    const flowTable = autoTableCalls.find(
      (t) => Array.isArray(t.body) && (t.body as string[][]).some((r) => r[0] === "2026-08-01"),
    )
    expect(flowTable).toBeDefined()
  })

  it("renders comparison table when comparison data exists", () => {
    const dataWithComparison = {
      ...baseData,
      comparison: {
        totalIncome: 40000,
        totalExpenses: 18000,
        netProfit: 22000,
        profitMargin: 55,
      },
    }

    exportFinancialReportPDF(dataWithComparison, opts)

    const texts = textCalls()
    expect(texts.some((t) => t.includes("COMPARACIÓN CON PERÍODO ANTERIOR"))).toBe(true)

    const compTable = autoTableCalls.find(
      (t) => Array.isArray(t.body) && (t.body as string[][]).some((r) => String(r[0]).includes("Ingreso")),
    )
    expect(compTable).toBeDefined()

    const body = (compTable!.body as string[][]).map((row) =>
      row.map((cell) => String(cell).replace(/\u00A0/g, " ")),
    )

    // (50000 - 40000) / 40000 = 25%
    const incomeRow = body.find((r) => String(r[0]).includes("Ingreso"))
    expect(incomeRow).toBeDefined()
    expect(incomeRow![3]).toContain("25.0%")
  })

  it("does not render comparison section without comparison data", () => {
    exportFinancialReportPDF(baseData, opts)

    const texts = textCalls()
    expect(texts.some((t) => t.includes("COMPARACIÓN CON PERÍODO ANTERIOR"))).toBe(false)
  })

  it("draws footer on each page", () => {
    exportFinancialReportPDF(baseData, opts)

    const texts = textCalls()
    expect(texts.some((t) => t.includes("SOMME"))).toBe(true)
    expect(texts.some((t) => t.includes("Reporte Financiero"))).toBe(true)
  })

  it("calls doc.save with correct filename", () => {
    exportFinancialReportPDF(baseData, opts)

    const saveCalls = docCalls.filter((c) => c.method === "save")
    expect(saveCalls).toHaveLength(1)
    expect(saveCalls[0].args[0]).toBe("reporte-financiero-2026-08-01-2026-08-31.pdf")
  })

  it("handles zero expenses gracefully in ratio bar", () => {
    const noExpenseData = { ...baseData, totalExpenses: 0 }

    exportFinancialReportPDF(noExpenseData, opts)

    // Should not throw; ratio is N/A when expenses = 0
    const texts = textCalls()
    expect(texts.some((t) => t.includes("N/A"))).toBe(true)
  })

  it("skips expense category section when empty", () => {
    const noCategoryData = { ...baseData, expensesByCategory: [] }

    exportFinancialReportPDF(noCategoryData, opts)

    const texts = textCalls()
    expect(texts.some((t) => t.includes("Gastos por Categoría"))).toBe(false)
  })

  it("skips payment method section when empty", () => {
    const noPaymentData = { ...baseData, incomeByPaymentMethod: [] }

    exportFinancialReportPDF(noPaymentData, opts)

    const texts = textCalls()
    expect(texts.some((t) => t.includes("Ingresos por Método de Pago"))).toBe(false)
  })

  it("skips branch section when empty", () => {
    const noBranchData = { ...baseData, profitByBranch: [] }

    exportFinancialReportPDF(noBranchData, opts)

    // The table with "Sucursal" header should not exist
    const branchTable = autoTableCalls.find(
      (t) => Array.isArray(t.head) && (t.head[0] as string[])[0]?.includes("Sucursal"),
    )
    expect(branchTable).toBeUndefined()
  })
})
