import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { prisma } from "@/lib/prisma"
import { generateReportWorkbook, REPORT_XLSX_MIME_TYPE } from "@/lib/reports/report-file"

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const permission = await requirePermission(request, "reports", "view")
  if (isPermissionError(permission)) return permission

  const { id } = await context.params
  const report = await prisma.generatedReport.findFirst({
    where: { id, userId: permission.userId },
  })
  if (!report) return NextResponse.json({ error: "Reporte no encontrado" }, { status: 404 })

  const content = await generateReportWorkbook(
    report.name,
    report.reportData as Record<string, unknown>,
    report.generatedAt,
  )
  const body = new ArrayBuffer(content.byteLength)
  new Uint8Array(body).set(content)
  return new NextResponse(body, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": REPORT_XLSX_MIME_TYPE,
      "Content-Disposition": `attachment; filename="${report.filename}"; filename*=UTF-8''${encodeURIComponent(report.filename)}`,
    },
  })
}

export const runtime = "nodejs"
export const dynamic = "force-dynamic"