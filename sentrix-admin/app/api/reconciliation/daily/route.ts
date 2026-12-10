import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { runDailyReconciliationWithPrisma } from "@/modules/reconciliation/infrastructure/run-daily-reconciliation"
import { logger } from "@/lib/server/logger"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "dashboard", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const { searchParams } = new URL(request.url)
    const date = searchParams.get("date") || undefined
    const { prisma } = await import("@/lib/prisma")
    const report = await runDailyReconciliationWithPrisma(prisma, date)

    return NextResponse.json(report)
  } catch (error) {
    logger.error("Daily reconciliation error", error)
    return NextResponse.json(
      { error: "Error al ejecutar reconciliacion diaria" },
      { status: 500 },
    )
  }
}

