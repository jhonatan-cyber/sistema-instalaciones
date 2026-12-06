import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextRequest, NextResponse } from "next/server"
import { exportPayrollsWithPrisma } from "@/modules/payrolls/interface/api/payrolls"
import { PayrollValidationError } from "@/modules/payrolls/domain/payroll"

export async function GET(request: NextRequest) {
  const access = await requirePermission(request, "payrolls", "view");
  if (isPermissionError(access)) return access;

  try {
    const searchParams = request.nextUrl.searchParams
    const startDate = searchParams.get("startDate") || ""
    const endDate = searchParams.get("endDate") || ""
    const format = searchParams.get("format") || "pdf"
    const includeDeductions = searchParams.get("includeDeductions") === "true"
    const includeBonuses = searchParams.get("includeBonuses") === "true"

    const payrolls = await exportPayrollsWithPrisma({ startDate, endDate })

    if (format === "excel") {
      const csvData = generateCSV(payrolls, includeDeductions, includeBonuses)
      return new NextResponse(csvData, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="planillas_${startDate}_${endDate}.csv"`,
        },
      })
    }

    const htmlContent = generateHTML(payrolls, includeDeductions, includeBonuses)
    return new NextResponse(htmlContent, {
      headers: {
        "Content-Type": "text/html",
        "Content-Disposition": `attachment; filename="planillas_${startDate}_${endDate}.html"`,
      },
    })
  } catch (error) {
    if (error instanceof PayrollValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ error: "Error al exportar planillas" }, { status: 500 })
  }
}

function generateCSV(
  payrolls: Array<{
    userName?: string
    periodStart: string
    periodEnd: string
    grossPay: number
    netPay: number
    status: string
    deductions: number
    bonuses: number
  }>,
  includeDeductions: boolean,
  includeBonuses: boolean,
): string {
  let csv = "Empleado,Periodo Inicio,Periodo Fin,Salario Bruto,Salario Neto,Estado\n"
  if (includeDeductions) csv = csv.replace("\n", ",Deducciones\n")
  if (includeBonuses) csv = csv.replace("\n", ",Bonificaciones\n")

  payrolls.forEach((payroll) => {
    let row = `"${payroll.userName ?? "Desconocido"}",${payroll.periodStart},${payroll.periodEnd},${payroll.grossPay},${payroll.netPay},${payroll.status}`
    if (includeDeductions) row += `,${payroll.deductions || 0}`
    if (includeBonuses) row += `,${payroll.bonuses || 0}`
    csv += `${row}\n`
  })

  return csv
}

function generateHTML(
  payrolls: Array<{
    userName?: string
    periodStart: string
    periodEnd: string
    grossPay: number
    netPay: number
    status: string
    deductions: number
    bonuses: number
  }>,
  includeDeductions: boolean,
  includeBonuses: boolean,
): string {
  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Reporte de Planillas</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        h1 { color: #333; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #4CAF50; color: white; }
        tr:nth-child(even) { background-color: #f2f2f2; }
        .total { font-weight: bold; background-color: #e8f5e9; }
      </style>
    </head>
    <body>
      <h1>Reporte de Planillas</h1>
      <p>Generado el: ${new Date().toLocaleDateString("es-BO")}</p>
      <table>
        <thead>
          <tr>
            <th>Empleado</th>
            <th>Periodo Inicio</th>
            <th>Periodo Fin</th>
            <th>Salario Bruto</th>
            ${includeDeductions ? "<th>Deducciones</th>" : ""}
            ${includeBonuses ? "<th>Bonificaciones</th>" : ""}
            <th>Salario Neto</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
  `

  let totalGross = 0
  let totalNet = 0
  let totalDeductions = 0
  let totalBonuses = 0

  payrolls.forEach((payroll) => {
    totalGross += payroll.grossPay
    totalNet += payroll.netPay
    totalDeductions += payroll.deductions || 0
    totalBonuses += payroll.bonuses || 0

    html += `
      <tr>
        <td>${payroll.userName ?? "Desconocido"}</td>
        <td>${payroll.periodStart}</td>
        <td>${payroll.periodEnd}</td>
        <td>Bs ${payroll.grossPay.toFixed(2)}</td>
        ${includeDeductions ? `<td>Bs ${(payroll.deductions || 0).toFixed(2)}</td>` : ""}
        ${includeBonuses ? `<td>Bs ${(payroll.bonuses || 0).toFixed(2)}</td>` : ""}
        <td>Bs ${payroll.netPay.toFixed(2)}</td>
        <td>${payroll.status}</td>
      </tr>
    `
  })

  html += `
          <tr class="total">
            <td colspan="3">TOTAL</td>
            <td>Bs ${totalGross.toFixed(2)}</td>
            ${includeDeductions ? `<td>Bs ${totalDeductions.toFixed(2)}</td>` : ""}
            ${includeBonuses ? `<td>Bs ${totalBonuses.toFixed(2)}</td>` : ""}
            <td>Bs ${totalNet.toFixed(2)}</td>
            <td></td>
          </tr>
        </tbody>
      </table>
    </body>
    </html>
  `

  return html
}
