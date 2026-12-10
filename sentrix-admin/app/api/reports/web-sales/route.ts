import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { prisma } from "@/lib/prisma"
import { getReportsWebSalesWithPrisma } from "@/modules/reports/interface/api/get-reports-web-sales"
function parseLocalDate(value: string | null, fallback: Date) {
  if (!value) return fallback

  const [year, month, day] = value.split("-").map(Number)
  if (!year || !month || !day) return fallback

  return new Date(year, month - 1, day)
}

function parseDateRange(startDate: string | null, endDate: string | null) {
  const now = new Date()
  const start = parseLocalDate(startDate, new Date(now.getFullYear(), now.getMonth(), 1))
  const end = parseLocalDate(endDate, new Date(now))

  start.setHours(0, 0, 0, 0)
  end.setHours(23, 59, 59, 999)

  return { start, end }
}

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "reports", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const searchParams = new URL(request.url).searchParams
    const { start, end } = parseDateRange(searchParams.get("startDate"), searchParams.get("endDate"))
    const branchId = searchParams.get("branchId")
    const compare = searchParams.get("compare") === "true"
    const compareStartRaw = searchParams.get("compareStartDate")
    const compareEndRaw = searchParams.get("compareEndDate")

    const report = await getReportsWebSalesWithPrisma(prisma, start, end, branchId)

    if (!compare) {
      return NextResponse.json(report)
    }

    const { start: compareStart, end: compareEnd } = parseDateRange(compareStartRaw, compareEndRaw)
    const comparison = await getReportsWebSalesWithPrisma(prisma, compareStart, compareEnd, branchId)

    return NextResponse.json({
      ...report,
      comparison: {
        totalSales: comparison.totalSales,
        totalOrders: comparison.totalOrders,
        averageTicket: comparison.averageTicket,
        completedOrders: comparison.completedOrders,
      },
    })
  } catch (error) {
    logger.error("Error al obtener reporte de ventas web:", error)
    return NextResponse.json(
      { error: "Error al obtener reporte de ventas web" },
      { status: 500 },
    )
  }
}
