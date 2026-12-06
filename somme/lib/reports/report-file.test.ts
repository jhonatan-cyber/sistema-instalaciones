import { describe, expect, it } from "vitest"
import { Workbook } from "exceljs"
import { generateReportWorkbook } from "./report-file"

async function loadWorkbook(bytes: Uint8Array) {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const workbook = new Workbook()
  await workbook.xlsx.load(copy.buffer)
  return workbook
}

describe("generateReportWorkbook", () => {
  it("creates a summary sheet and tabular sheets for report collections", async () => {
    const generatedAt = new Date("2026-12-05T07:00:00.000Z")
    const buffer = await generateReportWorkbook("Resumen semanal", {
      totalSales: 125,
      comparison: { totalOrders: 2 },
      salesByDay: [{ date: "2026-12-04", total: 125, orders: 2 }],
    }, generatedAt)
    const workbook = await loadWorkbook(buffer)

    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(["Resumen", "salesByDay"])
    expect(workbook.getWorksheet("Resumen")?.getCell("B1").value).toBe("Resumen semanal")
    expect(workbook.getWorksheet("Resumen")?.getCell("B5").value).toBe(125)
    expect(workbook.getWorksheet("Resumen")?.getCell("A6").value).toBe("comparison.totalOrders")
    expect(workbook.getWorksheet("Resumen")?.getCell("B6").value).toBe(2)
    expect(workbook.getWorksheet("salesByDay")?.getCell("A2").value).toBe("2026-12-04")
    expect(workbook.getWorksheet("salesByDay")?.getCell("B2").value).toBe(125)
    expect(workbook.getWorksheet("salesByDay")?.getCell("C2").value).toBe(2)
  })

  it("keeps worksheet names valid and unique", async () => {
    const buffer = await generateReportWorkbook("Reporte", {
      "ventas/diarias": [{ value: 1 }],
      "ventas?diarias": [{ value: 2 }],
    })
    const workbook = await loadWorkbook(buffer)

    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(["Resumen", "ventas diarias", "ventas diarias 2"])
  })
})