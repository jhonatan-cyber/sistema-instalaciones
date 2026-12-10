import { Workbook } from "exceljs"
import { saveAs } from "file-saver"
import type { Sale } from "@/lib/types"
import { formatDate, formatPaymentLabel, toLocalDateStr } from "@/lib/format-utils"

interface ExportCompletedSalesOptions {
  branchName: string
}

function paymentLabel(sale: Sale): string {
  if (Array.isArray(sale.payments) && sale.payments.length > 1) {
    return `Mixto (${sale.payments.map((payment) => formatPaymentLabel(payment.method)).join(" + ")})`
  }

  return formatPaymentLabel(sale.payments?.[0]?.method || sale.paymentMethod)
}

export async function exportCompletedSalesExcel(
  sales: Sale[],
  options: ExportCompletedSalesOptions,
): Promise<void> {
  const workbook = new Workbook()
  workbook.creator = "Sistema Somme"
  workbook.created = new Date()

  const worksheet = workbook.addWorksheet("Ventas completadas", {
    views: [{ state: "frozen", ySplit: 1 }],
  })
  worksheet.columns = [
    { header: "Tipo", key: "type", width: 14 },
    { header: "Fecha", key: "date", width: 16 },
    { header: "Total", key: "total", width: 18 },
    { header: "Método de pago", key: "paymentMethod", width: 32 },
  ]

  const header = worksheet.getRow(1)
  header.font = { bold: true, color: { argb: "FFFFFFFF" } }
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E293B" } }
  header.alignment = { vertical: "middle" }
  header.height = 22

  sales.forEach((sale) => {
    worksheet.addRow({
      type: "VENTA",
      date: formatDate(sale.date),
      total: Number(sale.total),
      paymentMethod: paymentLabel(sale),
    })
  })

  worksheet.getColumn("total").numFmt = '"Bs" #,##0.00'
  worksheet.autoFilter = "A1:D1"

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  })
  const safeBranchName = options.branchName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "todas"

  saveAs(blob, `ventas-completadas-${safeBranchName}-${toLocalDateStr()}.xlsx`)
}
