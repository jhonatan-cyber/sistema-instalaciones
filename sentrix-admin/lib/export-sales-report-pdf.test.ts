import { beforeEach, describe, expect, it, vi } from "vitest"
import { exportSalesReportPDF } from "./export-sales-report-pdf"

// jsPDF se mockea con un Proxy que registra todas las llamadas al doc.
const docCalls: Array<{ method: string; args: unknown[] }> = []
// Config capturado por el mock de autoTable (para aserciones de body/foot).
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
  salesByDay: [{ date: "2026-08-01", total: 1500, orders: 5 }],
  topProducts: [],
  salesByBranch: [{ branch: "Sucursal Centro", total: 12500 }],
  salesByPaymentMethod: [
    { method: "efectivo", total: 8000, count: 30, percentage: 64 },
    { method: "qr", total: 4500, count: 15, percentage: 36 },
  ],
  salesByHour: [{ hour: "12:00", total: 2000, orders: 8 }],
  salesList: [],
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

describe("exportSalesReportPDF", () => {
  beforeEach(() => {
    docCalls.length = 0
    autoTableCalls.length = 0
  })

  it("dibuja la leyenda de métodos con label, monto y porcentaje", () => {
    exportSalesReportPDF(baseData, opts)

    const texts = textCalls()
    // formatCurrency(8000) = "Bs 8.000" en es-BO
    expect(texts.some((t) => t.includes("Efectivo: Bs 8.000 (64.0%)"))).toBe(true)
    expect(texts.some((t) => t.includes("QR: Bs 4.500 (36.0%)"))).toBe(true)
  })

  it("usa el color por método en los rect de la leyenda", () => {
    exportSalesReportPDF(baseData, opts)

    // roundedRect de la leyenda usa hexToRgb(getPaymentColor(method)):
    // efectivo #10b981 → 16, 185, 129 (esparcidos como args separados)
    const fills = docCalls.filter((call) => call.method === "setFillColor")
    expect(
      fills.some((call) => call.args[0] === 16 && call.args[1] === 185 && call.args[2] === 129),
    ).toBe(true)
    // qr #3b82f6 → 59, 130, 246
    expect(
      fills.some((call) => call.args[0] === 59 && call.args[1] === 130 && call.args[2] === 246),
    ).toBe(true)
  })

  it("no dibuja la sección de métodos sin datos", () => {
    exportSalesReportPDF(
      { ...baseData, salesByPaymentMethod: [] },
      opts,
    )

    const texts = textCalls()
    expect(texts.some((t) => t.includes("Ventas por Método de Pago"))).toBe(false)
  })

  it("lista las sucursales con desglose y fila de total general", () => {
    exportSalesReportPDF(
      {
        ...baseData,
        totalSales: 3000,
        salesByBranch: [
          { branch: "Sucursal Centro", total: 1800, count: 12 },
          { branch: "Sucursal Norte", total: 1200, count: 8 },
        ],
      },
      opts,
    )

    const branchTable = autoTableCalls.find(
      (t) => Array.isArray(t.head) && (t.head[0] as string[])[0] === "Sucursal",
    )
    expect(branchTable).toBeDefined()

    const body = (branchTable!.body as string[][]).map((row) =>
      row.map((cell) => String(cell).replace(/\u00A0/g, " ")),
    )
    const foot = (branchTable!.foot as string[][]).map((row) =>
      row.map((cell) => String(cell).replace(/\u00A0/g, " ")),
    )

    // body: cada sucursal con monto y % del total
    expect(body).toEqual([
      ["Sucursal Centro", "12", "Bs 1.800", "60.0%"],
      ["Sucursal Norte", "8", "Bs 1.200", "40.0%"],
    ])
    // foot: total general con suma de transacciones y montos
    expect(foot).toEqual([
      ["Total general", "20", "Bs 3.000", "100.0%"],
    ])
  })
})
