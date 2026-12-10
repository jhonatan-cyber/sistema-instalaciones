import { Workbook } from "exceljs"
import { saveAs } from "file-saver"
import { formatCurrency, formatPaymentLabel } from "@/lib/format-utils"

interface TopProduct {
  name: string
  quantity: number
  total: number
  investment: number
  profit: number
}

interface SaleItem {
  id: string
  date: string
  client: string
  seller: string
  branch: string
  paymentMethod: string
  payments?: { method: string; amount: number }[] | null
  products: string
  subtotal: number
  discount: number
  total: number
  investment: number
  profit: number
}

interface SalesData {
  totalSales: number
  totalOrders: number
  averageTicket: number
  totalCustomers: number
  totalItems: number
  cancelledSales: number
  totalInvestment: number
  totalProfit: number
  profitMargin: number
  salesByDay: { date: string; total: number; orders: number }[]
  topProducts: TopProduct[]
  salesByBranch: { branch: string; total: number; count?: number }[]
  salesByPaymentMethod: { method: string; total: number; count: number; percentage: number }[]
  salesByHour: { hour: string; total: number; orders: number }[]
  salesList: SaleItem[]
  comparison?: {
    totalSales: number
    totalOrders: number
    averageTicket: number
    totalCustomers: number
  }
}

interface ExportOptions {
  startDate: string
  endDate: string
  branchName: string
}

function headerStyle(ws: any, row: number) {
  const r = ws.getRow(row)
  r.eachCell((cell: any) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E1E1E" } }
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } }
    cell.border = { bottom: { style: "thin" } }
  })
  r.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E1E1E" } }
}

export async function exportSalesReportExcel(data: SalesData, opts: ExportOptions) {
  const wb = new Workbook()
  wb.creator = "Sistema Somme"
  wb.created = new Date()

  // ── Hoja 1: Resumen ──────────────────────────────────────────────────────
  const summary = wb.addWorksheet("Resumen")
  summary.columns = [
    { header: "Métrica", key: "metric", width: 30 },
    { header: "Valor", key: "value", width: 25 },
  ]

  summary.addRow({ metric: "Reporte de Ventas", value: "" })
  summary.addRow({ metric: "Período", value: `${opts.startDate} → ${opts.endDate}` })
  summary.addRow({ metric: "Sucursal", value: opts.branchName })
  summary.addRow({ metric: "", value: "" })
  summary.addRow({ metric: "Total Ventas", value: formatCurrency(data.totalSales) })
  summary.addRow({ metric: "Total Órdenes", value: data.totalOrders })
  summary.addRow({ metric: "Ticket Promedio", value: formatCurrency(data.averageTicket) })
  summary.addRow({ metric: "Clientes Únicos", value: data.totalCustomers })
  summary.addRow({ metric: "Items Vendidos", value: data.totalItems })
  summary.addRow({ metric: "Canceladas", value: data.cancelledSales })
  summary.addRow({ metric: "Tasa de Éxito", value: data.totalOrders > 0 ? `${((data.totalOrders / (data.totalOrders + data.cancelledSales)) * 100).toFixed(1)}%` : "0%" })
  summary.addRow({ metric: "Total Invertido", value: formatCurrency(data.totalInvestment) })
  summary.addRow({ metric: "Ganancia Neta", value: formatCurrency(data.totalProfit) })
  summary.addRow({ metric: "Margen", value: `${data.profitMargin.toFixed(1)}%` })

  if (data.comparison) {
    summary.addRow({ metric: "", value: "" })
    summary.addRow({ metric: "— Comparación —", value: "" })
    summary.addRow({ metric: "Ventas período anterior", value: formatCurrency(data.comparison.totalSales) })
    summary.addRow({ metric: "Órdenes período anterior", value: data.comparison.totalOrders })
    summary.addRow({ metric: "Ticket promedio anterior", value: formatCurrency(data.comparison.averageTicket) })
    const change = data.comparison.totalSales > 0 ? ((data.totalSales - data.comparison.totalSales) / data.comparison.totalSales) * 100 : 0
    summary.addRow({ metric: "Variación ventas", value: `${change >= 0 ? "+" : ""}${change.toFixed(1)}%` })
  }

  // ── Hoja 2: Ventas Diarias ───────────────────────────────────────────────
  if (data.salesByDay.length > 0) {
    const daily = wb.addWorksheet("Ventas Diarias")
    daily.columns = [
      { header: "Fecha", key: "date", width: 15 },
      { header: "Órdenes", key: "orders", width: 12 },
      { header: "Total Ventas", key: "total", width: 20 },
    ]
    headerStyle(daily, 1)
    data.salesByDay.forEach((d) => daily.addRow({ date: d.date, orders: d.orders, total: d.total }))
    daily.addRow({ date: "TOTAL", orders: data.salesByDay.reduce((s, d) => s + d.orders, 0), total: data.salesByDay.reduce((s, d) => s + d.total, 0) })
  }

  // ── Hoja 3: Top Productos ────────────────────────────────────────────────
  if (data.topProducts.length > 0) {
    const products = wb.addWorksheet("Top Productos")
    products.columns = [
      { header: "Producto", key: "name", width: 35 },
      { header: "Cantidad", key: "quantity", width: 12 },
      { header: "Ingresos", key: "total", width: 18 },
      { header: "Inversión", key: "investment", width: 18 },
      { header: "Ganancia", key: "profit", width: 18 },
      { header: "Margen %", key: "margin", width: 12 },
    ]
    headerStyle(products, 1)
    data.topProducts.forEach((p) =>
      products.addRow({
        name: p.name,
        quantity: p.quantity,
        total: p.total,
        investment: p.investment,
        profit: p.profit,
        margin: p.total > 0 ? `${((p.profit / p.total) * 100).toFixed(1)}%` : "0%",
      }),
    )
  }

  // ── Hoja 4: Métodos de Pago ──────────────────────────────────────────────
  if (data.salesByPaymentMethod.length > 0) {
    const payments = wb.addWorksheet("Métodos de Pago")
    payments.columns = [
      { header: "Método", key: "method", width: 20 },
      { header: "Transacciones", key: "count", width: 15 },
      { header: "Total", key: "total", width: 20 },
      { header: "% del Total", key: "percentage", width: 14 },
    ]
    headerStyle(payments, 1)
    data.salesByPaymentMethod.forEach((m) =>
      payments.addRow({
        method: formatPaymentLabel(m.method),
        count: m.count,
        total: m.total,
        percentage: `${m.percentage.toFixed(1)}%`,
      }),
    )
  }

  // ── Hoja 5: Ventas por Sucursal ──────────────────────────────────────────
  const branchData = data.salesByBranch.length > 0
    ? data.salesByBranch
    : [{ branch: opts.branchName, total: data.totalSales, count: data.totalOrders }]

  if (branchData.length > 0) {
    const branches = wb.addWorksheet("Por Sucursal")
    branches.columns = [
      { header: "Sucursal", key: "branch", width: 25 },
      { header: "Transacciones", key: "count", width: 15 },
      { header: "Total Ventas", key: "total", width: 20 },
      { header: "% del Total", key: "percentage", width: 14 },
    ]
    headerStyle(branches, 1)
    branchData.forEach((b) =>
      branches.addRow({
        branch: b.branch,
        count: b.count ?? 0,
        total: b.total,
        percentage: data.totalSales > 0 ? `${((b.total / data.totalSales) * 100).toFixed(1)}%` : "0%",
      }),
    )
  }

  // ── Hoja 6: Listado Completo ─────────────────────────────────────────────
  if (data.salesList.length > 0) {
    const list = wb.addWorksheet("Listado de Ventas")
    list.columns = [
      { header: "ID", key: "id", width: 12 },
      { header: "Fecha", key: "date", width: 14 },
      { header: "Cliente", key: "client", width: 25 },
      { header: "Vendedor", key: "seller", width: 25 },
      { header: "Sucursal", key: "branch", width: 20 },
      { header: "Productos", key: "products", width: 40 },
      { header: "Pago", key: "payment", width: 18 },
      { header: "Subtotal", key: "subtotal", width: 15 },
      { header: "Descuento", key: "discount", width: 14 },
      { header: "Total", key: "total", width: 15 },
      { header: "Inversión", key: "investment", width: 15 },
      { header: "Ganancia", key: "profit", width: 15 },
    ]
    headerStyle(list, 1)
    data.salesList.forEach((s) => {
      const hasSplit = Array.isArray(s.payments) && s.payments.length > 1
      const paymentCell = hasSplit
        ? `Mixto (${s.payments!.map((p) => `${formatPaymentLabel(p.method)} ${formatCurrency(p.amount)}`).join(" + ")})`
        : formatPaymentLabel(s.paymentMethod)

      list.addRow({
        id: s.id,
        date: new Date(s.date).toLocaleDateString("es-BO"),
        client: s.client,
        seller: s.seller,
        branch: s.branch,
        products: s.products,
        payment: paymentCell,
        subtotal: s.subtotal,
        discount: s.discount || 0,
        total: s.total,
        investment: s.investment,
        profit: s.profit,
      })
    })
  }

  // ── Descargar ────────────────────────────────────────────────────────────
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  })
  saveAs(blob, `reporte-ventas-${opts.startDate}-${opts.endDate}.xlsx`)
}
