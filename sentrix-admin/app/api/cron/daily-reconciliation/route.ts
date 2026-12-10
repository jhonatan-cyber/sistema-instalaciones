import { NextRequest, NextResponse } from "next/server"
import { runDailyReconciliationWithPrisma } from "@/modules/reconciliation/infrastructure/run-daily-reconciliation"
import { logger } from "@/lib/server/logger"

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization")
  const expectedSecret = process.env.CRON_SECRET

  if (!expectedSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET no configurado en el servidor" },
      { status: 500 },
    )
  }

  if (!authHeader || authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get("date") || undefined
    const { prisma } = await import("@/lib/prisma")
    const report = await runDailyReconciliationWithPrisma(prisma, date)

    logger.info("cron.daily_reconciliation.completed", {
      date: report.date,
      checkedCashRecords: report.checkedCashRecords,
      checkedPurchases: report.checkedPurchases,
      cashIssues: report.cashIssues.length,
      purchaseCoverageIssues: report.purchaseCoverageIssues.length,
    })

    return NextResponse.json({
      success: true,
      report,
    })
  } catch (error) {
    logger.error("cron.daily_reconciliation.failed", error)
    return NextResponse.json(
      { error: "Error al ejecutar reconciliacion diaria" },
      { status: 500 },
    )
  }
}

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

