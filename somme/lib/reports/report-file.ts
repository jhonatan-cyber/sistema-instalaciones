import { Workbook } from "exceljs"

export const REPORT_XLSX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function toCellValue(value: unknown): string | number | boolean | Date | null {
  if (value === null || value === undefined) return null
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value
  if (value instanceof Date) return value
  return JSON.stringify(value)
}

function getSummaryMetrics(record: Record<string, unknown>, prefix = ""): Array<{ label: string; value: unknown }> {
  return Object.entries(record).flatMap(([key, value]) => {
    if (value === null || value === undefined || Array.isArray(value)) return []
    const label = prefix ? `${prefix}.${key}` : key
    const nested = asRecord(value)
    return nested ? getSummaryMetrics(nested, label) : [{ label, value }]
  })
}

function sheetName(value: string, used: Set<string>): string {
  const cleaned = [...value].map((character) => "\\/*?:[]".includes(character) ? " " : character).join("")
  const base = cleaned.trim().slice(0, 31) || "Datos"
  let name = base
  let suffix = 2
  while (used.has(name.toLocaleLowerCase())) {
    const tail = ` ${suffix++}`
    name = `${base.slice(0, 31 - tail.length)}${tail}`
  }
  used.add(name.toLocaleLowerCase())
  return name
}

export async function generateReportWorkbook(
  title: string,
  reportData: Record<string, unknown>,
  generatedAt = new Date(),
): Promise<Buffer> {
  const workbook = new Workbook()
  workbook.creator = "Sistema Somme"
  workbook.created = generatedAt
  workbook.title = title

  const usedSheetNames = new Set<string>()
  const summary = workbook.addWorksheet(sheetName("Resumen", usedSheetNames))
  summary.getColumn(1).width = 36
  summary.getColumn(2).width = 32
  summary.addRow(["Reporte", title])
  summary.addRow(["Generado", generatedAt.toISOString()])
  summary.addRow([])
  summary.addRow(["Métrica", "Valor"])

  for (const metric of getSummaryMetrics(reportData)) {
    summary.addRow([metric.label, toCellValue(metric.value)])
  }
  summary.getRow(1).font = { bold: true, size: 14 }
  summary.getRow(4).font = { bold: true, color: { argb: "FFFFFFFF" } }
  summary.getRow(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E1E1E" } }

  for (const [key, value] of Object.entries(reportData)) {
    if (!Array.isArray(value) || value.length === 0) continue
    const records = value.map(asRecord)
    const columns = [...new Set(records.flatMap((record) => record ? Object.keys(record) : ["value"]))]
    const worksheet = workbook.addWorksheet(sheetName(key, usedSheetNames))
    worksheet.addRow(columns)
    worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } }
    worksheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E1E1E" } }
    worksheet.views = [{ state: "frozen", ySplit: 1 }]
    records.forEach((record, index) => {
      const item: Record<string, unknown> = record ?? { value: value[index] }
      worksheet.addRow(columns.map((column) => toCellValue(item[column])))
    })
    worksheet.columns = columns.map((column) => ({
      header: column,
      key: column,
      width: Math.min(42, Math.max(14, column.length + 4)),
    }))
    worksheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } }
  }

  return Buffer.from(await workbook.xlsx.writeBuffer())
}