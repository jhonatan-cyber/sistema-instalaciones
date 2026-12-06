import { Workbook } from "exceljs"
import { saveAs } from "file-saver"
import { formatCurrency } from "@/lib/format-utils"

interface InventoryData {
  totalProducts: number
  totalValue: number
  totalSaleValue: number
  potentialProfit: number
  lowStockCount: number
  outOfStockCount: number
  productsByCategory: { category: string; count: number; value: number; saleValue: number }[]
  productsByBranch: { branch: string; count: number; value: number }[]
  lowStockProducts: { name: string; code: string; category: string; branch: string; stock: number; minimumStock: number; purchasePrice: number; salePrice: number }[]
  outOfStockProducts: { name: string; code: string; category: string; branch: string; minimumStock: number; purchasePrice: number; salePrice: number }[]
  rotation: { name: string; code: string; category: string; branch: string; stock: number; soldQty90d: number; revenue90d: number; profit90d: number; purchasePrice: number; salePrice: number; marginPercent: number }[]
  profitability: { name: string; code: string; category: string; branch: string; stock: number; purchasePrice: number; salePrice: number; marginPercent: number; stockValue: number; potentialRevenue: number; potentialProfit: number }[]
  productList: { name: string; code: string; category: string; branch: string; stock: number; minimumStock: number; purchasePrice: number; salePrice: number; stockValue: number; saleValue: number; status: string }[]
}

interface ExportOptions {
  branchName: string
  categoryName: string
}

function applyHeaderStyle(ws: any) {
  const row = ws.getRow(1)
  row.eachCell((cell: any) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E1E1E" } }
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } }
    cell.border = { bottom: { style: "thin" } }
  })
}

function addSheet(wb: Workbook, name: string, cols: { header: string; key: string; width: number }[]): any {
  const ws = wb.addWorksheet(name)
  ws.columns = cols
  applyHeaderStyle(ws)
  return ws
}

export async function exportInventoryReportExcel(data: InventoryData, opts: ExportOptions) {
  const wb = new Workbook()
  wb.creator = "Sistema Somme"
  wb.created = new Date()

  // ── Hoja 1: Resumen ──────────────────────────────────────────────────────
  const summary = addSheet(wb, "Resumen", [
    { header: "Métrica", key: "metric", width: 30 },
    { header: "Valor", key: "value", width: 25 },
  ])
  summary.addRow({ metric: "Reporte de Inventario", value: "" })
  summary.addRow({ metric: "Sucursal", value: opts.branchName })
  summary.addRow({ metric: "Categoría", value: opts.categoryName })
  summary.addRow({ metric: "", value: "" })
  summary.addRow({ metric: "Total Productos", value: data.totalProducts })
  summary.addRow({ metric: "Valor en Inventario", value: formatCurrency(data.totalValue) })
  summary.addRow({ metric: "Valor de Venta", value: formatCurrency(data.totalSaleValue) })
  summary.addRow({ metric: "Ganancia Potencial", value: formatCurrency(data.potentialProfit) })
  summary.addRow({ metric: "Stock Bajo", value: data.lowStockCount })
  summary.addRow({ metric: "Sin Stock", value: data.outOfStockCount })

  const margin = data.totalSaleValue > 0 ? ((data.totalSaleValue - data.totalValue) / data.totalSaleValue) * 100 : 0
  summary.addRow({ metric: "Margen Promedio", value: `${margin.toFixed(1)}%` })
  summary.addRow({ metric: "", value: "" })
  summary.addRow({ metric: "Inversión vs Ganancia", value: "" })
  summary.addRow({ metric: "Inversión (costo)", value: formatCurrency(data.totalValue) })
  summary.addRow({ metric: "Ganancia potencial", value: formatCurrency(data.potentialProfit) })
  if (data.totalValue + data.potentialProfit > 0) {
    summary.addRow({ metric: "Ratio inversión/ganancia", value: `${((data.totalValue / (data.totalValue + data.potentialProfit)) * 100).toFixed(0)}% / ${((data.potentialProfit / (data.totalValue + data.potentialProfit)) * 100).toFixed(0)}%` })
  }

  // ── Hoja 2: Por Categoría ────────────────────────────────────────────────
  if (data.productsByCategory.length > 0) {
    const cat = addSheet(wb, "Por Categoría", [
      { header: "Categoría", key: "category", width: 25 },
      { header: "Productos", key: "count", width: 12 },
      { header: "Valor Costo", key: "value", width: 18 },
      { header: "Valor Venta", key: "saleValue", width: 18 },
      { header: "Ganancia Pot.", key: "profit", width: 18 },
      { header: "Margen", key: "margin", width: 12 },
    ])
    data.productsByCategory.forEach((c) =>
      cat.addRow({
        category: c.category,
        count: c.count,
        value: c.value,
        saleValue: c.saleValue,
        profit: c.saleValue - c.value,
        margin: c.saleValue > 0 ? `${(((c.saleValue - c.value) / c.saleValue) * 100).toFixed(1)}%` : "0%",
      }),
    )
  }

  // ── Hoja 3: Por Sucursal ─────────────────────────────────────────────────
  if (data.productsByBranch.length > 0) {
    const branch = addSheet(wb, "Por Sucursal", [
      { header: "Sucursal", key: "branch", width: 25 },
      { header: "Productos", key: "count", width: 12 },
      { header: "Valor Inventario", key: "value", width: 20 },
    ])
    data.productsByBranch.forEach((b) =>
      branch.addRow({ branch: b.branch, count: b.count, value: b.value }),
    )
  }

  // ── Hoja 4: Rotación 90 días ─────────────────────────────────────────────
  if (data.rotation.length > 0) {
    const rot = addSheet(wb, "Rotación 90 días", [
      { header: "Producto", key: "name", width: 35 },
      { header: "Código", key: "code", width: 15 },
      { header: "Categoría", key: "category", width: 20 },
      { header: "Sucursal", key: "branch", width: 20 },
      { header: "Stock", key: "stock", width: 10 },
      { header: "Vendido 90d", key: "sold", width: 12 },
      { header: "Ingresos 90d", key: "revenue", width: 18 },
      { header: "Ganancia 90d", key: "profit", width: 18 },
      { header: "Margen %", key: "margin", width: 12 },
    ])
    data.rotation.forEach((r) =>
      rot.addRow({
        name: r.name,
        code: r.code,
        category: r.category,
        branch: r.branch,
        stock: r.stock,
        sold: r.soldQty90d,
        revenue: r.revenue90d,
        profit: r.profit90d,
        margin: `${r.marginPercent}%`,
      }),
    )
  }

  // ── Hoja 5: Stock Bajo ───────────────────────────────────────────────────
  if (data.lowStockProducts.length > 0) {
    const low = addSheet(wb, "Stock Bajo", [
      { header: "Producto", key: "name", width: 35 },
      { header: "Código", key: "code", width: 15 },
      { header: "Categoría", key: "category", width: 20 },
      { header: "Sucursal", key: "branch", width: 20 },
      { header: "Stock", key: "stock", width: 10 },
      { header: "Mínimo", key: "min", width: 10 },
      { header: "Déficit", key: "deficit", width: 10 },
      { header: "P. Costo", key: "cost", width: 15 },
      { header: "P. Venta", key: "sale", width: 15 },
    ])
    data.lowStockProducts.forEach((p) =>
      low.addRow({
        name: p.name,
        code: p.code,
        category: p.category,
        branch: p.branch,
        stock: p.stock,
        min: p.minimumStock,
        deficit: p.minimumStock - p.stock,
        cost: p.purchasePrice,
        sale: p.salePrice,
      }),
    )
    // Highlight low stock rows
    for (let i = 2; i <= data.lowStockProducts.length + 1; i++) {
      low.getRow(i).eachCell((cell: any) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFBEB" } }
      })
    }
  }

  // ── Hoja 6: Productos Agotados ───────────────────────────────────────────
  if (data.outOfStockProducts.length > 0) {
    const oos = addSheet(wb, "Agotados", [
      { header: "Producto", key: "name", width: 35 },
      { header: "Código", key: "code", width: 15 },
      { header: "Categoría", key: "category", width: 20 },
      { header: "Sucursal", key: "branch", width: 20 },
      { header: "Mínimo", key: "min", width: 10 },
      { header: "P. Costo", key: "cost", width: 15 },
      { header: "P. Venta", key: "sale", width: 15 },
    ])
    data.outOfStockProducts.forEach((p) =>
      oos.addRow({
        name: p.name,
        code: p.code,
        category: p.category,
        branch: p.branch,
        min: p.minimumStock,
        cost: p.purchasePrice,
        sale: p.salePrice,
      }),
    )
    // Highlight out-of-stock rows
    for (let i = 2; i <= data.outOfStockProducts.length + 1; i++) {
      oos.getRow(i).eachCell((cell: any) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF2F2" } }
      })
    }
  }

  // ── Hoja 7: Rentabilidad ─────────────────────────────────────────────────
  if (data.profitability.length > 0) {
    const prof = addSheet(wb, "Rentabilidad", [
      { header: "Producto", key: "name", width: 35 },
      { header: "Código", key: "code", width: 15 },
      { header: "Categoría", key: "category", width: 20 },
      { header: "Sucursal", key: "branch", width: 20 },
      { header: "Stock", key: "stock", width: 10 },
      { header: "P. Costo", key: "cost", width: 15 },
      { header: "P. Venta", key: "sale", width: 15 },
      { header: "Margen %", key: "margin", width: 12 },
      { header: "Valor Inv.", key: "stockValue", width: 18 },
      { header: "Ganancia Pot.", key: "potential", width: 18 },
    ])
    data.profitability.forEach((p) =>
      prof.addRow({
        name: p.name,
        code: p.code,
        category: p.category,
        branch: p.branch,
        stock: p.stock,
        cost: p.purchasePrice,
        sale: p.salePrice,
        margin: `${p.marginPercent}%`,
        stockValue: p.stockValue,
        potential: p.potentialProfit,
      }),
    )
  }

  // ── Hoja 8: Listado Completo ─────────────────────────────────────────────
  if (data.productList.length > 0) {
    const list = addSheet(wb, "Listado Completo", [
      { header: "Producto", key: "name", width: 35 },
      { header: "Código", key: "code", width: 15 },
      { header: "Categoría", key: "category", width: 20 },
      { header: "Sucursal", key: "branch", width: 20 },
      { header: "Stock", key: "stock", width: 10 },
      { header: "Mínimo", key: "min", width: 10 },
      { header: "P. Costo", key: "cost", width: 15 },
      { header: "P. Venta", key: "sale", width: 15 },
      { header: "Val. Costo", key: "stockValue", width: 18 },
      { header: "Val. Venta", key: "saleValue", width: 18 },
      { header: "Estado", key: "status", width: 14 },
    ])
    data.productList.forEach((p) =>
      list.addRow({
        name: p.name,
        code: p.code,
        category: p.category,
        branch: p.branch,
        stock: p.stock,
        min: p.minimumStock,
        cost: p.purchasePrice,
        sale: p.salePrice,
        stockValue: p.stockValue,
        saleValue: p.saleValue,
        status: p.status === "agotado" ? "Agotado" : p.status === "bajo" ? "Stock bajo" : "OK",
      }),
    )
  }

  // ── Descargar ────────────────────────────────────────────────────────────
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  })
  saveAs(blob, `reporte-inventario-${new Date().toISOString().slice(0, 10)}.xlsx`)
}
