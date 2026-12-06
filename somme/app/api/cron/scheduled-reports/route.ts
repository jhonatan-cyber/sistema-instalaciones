import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { processScheduledReport } from "@/lib/reports/scheduled-report-service"

export async function GET(request: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET
  if (!expectedSecret) {
    return NextResponse.json({ error: "CRON_SECRET no configurado en el servidor" }, { status: 500 })
  }
  if (request.headers.get("authorization") !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const now = new Date()
  const dueReports = await prisma.scheduledReport.findMany({
    where: { enabled: true, nextRunAt: { lte: now } },
    orderBy: { nextRunAt: "asc" },
    take: 25,
  })
  const results: Array<{ id: string; success: boolean; reportId?: string; error?: string }> = []

  for (const schedule of dueReports) {
    try {
      const report = await processScheduledReport(schedule)
      results.push({ id: schedule.id, success: true, reportId: report.id })
    } catch (error) {
      results.push({
        id: schedule.id,
        success: false,
        error: error instanceof Error ? error.message : "No se pudo procesar el reporte.",
      })
    }
  }

  const success = results.every((result) => result.success)
  return NextResponse.json({ success, processed: results.length, results })
}

export const runtime = "nodejs"
export const dynamic = "force-dynamic"