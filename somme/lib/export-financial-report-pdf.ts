import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { formatCurrency, formatPaymentLabel } from "@/lib/format-utils"
import { sanitizePdfText as s } from "@/lib/pdf-utils"
import { PAGE_W, MARGIN, CONTENT_W, sectionTitle, checkPage, kpiBox, miniBar, tableEndY } from "@/lib/pdf-helpers"

interface FinancialData {
  totalIncome: number
  totalExpenses: number
  totalPurchases: number
  netProfit: number
  profitMargin: number
  roi: number
  accountsReceivable: number
  accountsPayable: number
  incomeByDay: { date: string; income: number; expenses: number; profit: number }[]
  expensesByCategory: { category: string; amount: number }[]
  incomeByPaymentMethod: { method: string; amount: number }[]
  cashFlow: { date: string; inflow: number; outflow: number; balance: number }[]
  profitByBranch: { branch: string; income: number; expenses: number; profit: number }[]
  comparison?: {
    totalIncome: number
    totalExpenses: number
    netProfit: number
    profitMargin: number
  }
}

interface ExportOptions {
  startDate: string
  endDate: string
  branchName: string
}

export function exportFinancialReportPDF(data: FinancialData, opts: ExportOptions) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
  let y = 0

  // ══════════════════════════════════════════════════════════════════════════
  // PORTADA
  // ══════════════════════════════════════════════════════════════════════════
  doc.setFillColor(15, 15, 15)
  doc.rect(0, 0, PAGE_W, 42, "F")

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont("helvetica", "bold")
  doc.text("SOMME", MARGIN, 16)

  doc.setFontSize(10)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(180, 180, 180)
  doc.text(s("Sistema de Gestión Empresarial"), MARGIN, 22)

  doc.setFontSize(13)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(255, 255, 255)
  doc.text(s("Reporte Financiero"), MARGIN, 32)

  doc.setFontSize(8)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(200, 200, 200)
  doc.text(s(`Período: ${opts.startDate}  →  ${opts.endDate}   |   Sucursal: ${opts.branchName}`), MARGIN, 38)
  doc.text(
    `Generado: ${new Date().toLocaleDateString("es-BO")} ${new Date().toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" })}`,
    PAGE_W - MARGIN,
    38,
    { align: "right" },
  )

  y = 52

  // ══════════════════════════════════════════════════════════════════════════
  // 1. KPIs PRINCIPALES
  // ══════════════════════════════════════════════════════════════════════════
  y = sectionTitle(doc, "Resumen Financiero", y)

  const colW = (CONTENT_W - 6) / 4
  const kpis = [
    { label: s("Total Ingresos"), value: formatCurrency(data.totalIncome), accent: [16, 185, 129] as [number, number, number] },
    { label: s("Total Gastos"), value: formatCurrency(data.totalExpenses), accent: [239, 68, 68] as [number, number, number] },
    { label: s("Ganancia Neta"), value: formatCurrency(data.netProfit), accent: [59, 130, 246] as [number, number, number] },
    { label: s("Margen"), value: `${data.profitMargin.toFixed(1)}%`, accent: [139, 92, 246] as [number, number, number] },
    { label: s("Total Compras"), value: formatCurrency(data.totalPurchases), accent: [30, 30, 30] as [number, number, number] },
    { label: s("ROI"), value: `${data.roi.toFixed(1)}%`, accent: [16, 185, 129] as [number, number, number] },
    { label: s("Ctas. por Cobrar"), value: formatCurrency(data.accountsReceivable), accent: [245, 158, 11] as [number, number, number] },
    { label: s("Ctas. por Pagar"), value: formatCurrency(data.accountsPayable), accent: [239, 68, 68] as [number, number, number] },
  ]

  kpis.forEach((k, i) => {
    const col = i % 4
    const row = Math.floor(i / 4)
    kpiBox(doc, k.label, k.value, MARGIN + col * (colW + 2), y + row * 22, colW, k.accent)
  })
  y += Math.ceil(kpis.length / 4) * 22 + 6

  // ══════════════════════════════════════════════════════════════════════════
  // 2. RELACIÓN INGRESOS / GASTOS
  // ══════════════════════════════════════════════════════════════════════════
  y = checkPage(doc, y, 30)
  y = sectionTitle(doc, s("Relación Ingresos / Gastos"), y)

  const igTotal = data.totalIncome + data.totalExpenses
  if (igTotal > 0) {
    const incomeRatio = data.totalIncome / igTotal
    doc.setFillColor(16, 185, 129)
    doc.roundedRect(MARGIN, y, CONTENT_W * incomeRatio, 6, 1, 1, "F")
    doc.setFillColor(239, 68, 68)
    doc.roundedRect(MARGIN + CONTENT_W * incomeRatio, y, CONTENT_W * (1 - incomeRatio), 6, 1, 1, "F")
    doc.setFontSize(7)
    doc.setTextColor(100)
    doc.text(
      s(`Ingresos ${data.totalIncome > 0 ? ((data.totalIncome / igTotal) * 100).toFixed(1) : 0}%   |   Gastos ${data.totalExpenses > 0 ? ((data.totalExpenses / igTotal) * 100).toFixed(1) : 0}%   |   Ratio: ${data.totalExpenses > 0 ? (data.totalIncome / data.totalExpenses).toFixed(2) : "N/A"}:1`),
      MARGIN,
      y + 11,
    )
    y += 16
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 3. GASTOS POR CATEGORÍA
  // ══════════════════════════════════════════════════════════════════════════
  if (data.expensesByCategory.length > 0) {
    y = checkPage(doc, y, 55)
    y = sectionTitle(doc, s("Gastos por Categoría"), y)

    miniBar(
      doc,
      data.expensesByCategory.map((c) => ({ label: c.category, value: c.amount })),
      MARGIN, y, CONTENT_W, 28, [239, 68, 68],
    )
    y += 38

    autoTable(doc, {
      startY: y,
      head: [[s("Categoría"), "Monto", "% del Total"]],
      body: data.expensesByCategory.map((c) => [
        s(c.category),
        formatCurrency(c.amount),
        data.totalExpenses > 0 ? `${((c.amount / data.totalExpenses) * 100).toFixed(1)}%` : "0%",
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "center" } },
      margin: { left: MARGIN, right: MARGIN },
    })
    y = tableEndY(doc, y) + 8
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 4. INGRESOS POR MÉTODO DE PAGO
  // ══════════════════════════════════════════════════════════════════════════
  if (data.incomeByPaymentMethod.length > 0) {
    y = checkPage(doc, y, 55)
    y = sectionTitle(doc, s("Ingresos por Método de Pago"), y)

    miniBar(
      doc,
      data.incomeByPaymentMethod.map((m) => ({ label: formatPaymentLabel(m.method), value: m.amount })),
      MARGIN, y, CONTENT_W, 28, [16, 185, 129],
    )
    y += 38

    autoTable(doc, {
      startY: y,
      head: [[s("Método"), "Monto", "% del Total"]],
      body: data.incomeByPaymentMethod.map((m) => [
        s(formatPaymentLabel(m.method)),
        formatCurrency(m.amount),
        data.totalIncome > 0 ? `${((m.amount / data.totalIncome) * 100).toFixed(1)}%` : "0%",
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "center" } },
      margin: { left: MARGIN, right: MARGIN },
    })
    y = tableEndY(doc, y) + 8
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 5. RENDIMIENTO POR SUCURSAL
  // ══════════════════════════════════════════════════════════════════════════
  if (data.profitByBranch.length > 0) {
    y = checkPage(doc, y, 55)
    y = sectionTitle(doc, s("Rendimiento por Sucursal"), y)

    autoTable(doc, {
      startY: y,
      head: [[s("Sucursal"), "Ingresos", "Gastos", "Ganancia"]],
      body: data.profitByBranch.map((b) => [
        s(b.branch),
        formatCurrency(b.income),
        formatCurrency(b.expenses),
        formatCurrency(b.profit),
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
      margin: { left: MARGIN, right: MARGIN },
    })
    y = tableEndY(doc, y) + 8
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 6. FLUJO DIARIO (landscape)
  // ══════════════════════════════════════════════════════════════════════════
  if (data.incomeByDay.length > 0) {
    doc.addPage("a4", "landscape")
    y = 14
    const LW = 297
    const LM = 14

    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(30, 30, 30)
    doc.text(s("FLUJO FINANCIERO DIARIO").toUpperCase(), LM, y)
    doc.setDrawColor(220, 220, 220)
    doc.setLineWidth(0.3)
    doc.line(LM, y + 1.5, LW - LM, y + 1.5)
    y += 7

    autoTable(doc, {
      startY: y,
      head: [[s("Fecha"), "Entradas", "Salidas", s("Balance Acum.")]],
      body: data.cashFlow.map((d) => [
        d.date,
        formatCurrency(d.inflow),
        formatCurrency(d.outflow),
        formatCurrency(d.balance),
      ]),
      styles: { fontSize: 7.5, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" } },
      margin: { left: LM, right: LM },
    })
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 7. COMPARACIÓN CON PERÍODO ANTERIOR
  // ══════════════════════════════════════════════════════════════════════════
  if (data.comparison) {
    y = checkPage(doc, y, 50)
    y = sectionTitle(doc, s("Comparación con Período Anterior"), y)

    const trend = (curr: number, prev: number) => {
      if (!prev) return "-"
      const pct = ((curr - prev) / prev) * 100
      return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`
    }

    autoTable(doc, {
      startY: y,
      head: [[s("Métrica"), s("Período Actual"), s("Período Anterior"), s("Variación")]],
      body: [
        [s("Ingresos"), formatCurrency(data.totalIncome), formatCurrency(data.comparison.totalIncome), trend(data.totalIncome, data.comparison.totalIncome)],
        [s("Gastos"), formatCurrency(data.totalExpenses), formatCurrency(data.comparison.totalExpenses), trend(data.totalExpenses, data.comparison.totalExpenses)],
        [s("Ganancia Neta"), formatCurrency(data.netProfit), formatCurrency(data.comparison.netProfit), trend(data.netProfit, data.comparison.netProfit)],
        [s("Margen"), `${data.profitMargin.toFixed(1)}%`, `${data.comparison.profitMargin.toFixed(1)}%`, trend(data.profitMargin, data.comparison.profitMargin)],
      ],
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [30, 30, 30], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 248, 248] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "center" } },
      margin: { left: MARGIN, right: MARGIN },
    })
  }

  // ══════════════════════════════════════════════════════════════════════════
  // PIE DE PÁGINA
  // ══════════════════════════════════════════════════════════════════════════
  const totalPages = (doc as unknown as { internal: { getNumberOfPages: () => number } }).internal.getNumberOfPages()
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i)
    const pw = doc.internal.pageSize.getWidth()
    const ph = doc.internal.pageSize.getHeight()
    doc.setFontSize(6.5)
    doc.setTextColor(160)
    doc.setFont("helvetica", "normal")
    doc.text(
      s(`SOMME  •  Reporte Financiero  •  ${opts.startDate} - ${opts.endDate}  •  Página ${i} de ${totalPages}`),
      pw / 2,
      ph - 5,
      { align: "center" },
    )
  }

  doc.save(`reporte-financiero-${opts.startDate}-${opts.endDate}.pdf`)
}
