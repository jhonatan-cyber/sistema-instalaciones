import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { logger } from "@/lib/server/logger"
import { listAttendancesWithPrisma } from "@/modules/attendances/interface/api/attendances"
import { todayBoliviaRange } from "@/lib/server/date-utils"
import { omitProductCost } from "../_lib/products"

export const dynamic = "force-dynamic"

function todayInBolivia() {
  const date = todayBoliviaRange().gte
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/La_Paz",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

export async function GET(request: NextRequest) {
  try {
    const access = await requirePermission(request, "attendance", "view")
    if (isPermissionError(access)) return access

    const { searchParams } = new URL(request.url)
    const attendances = await listAttendancesWithPrisma(
      { date: searchParams.get("date") || todayInBolivia(), userId: access.userId },
      access.userId,
      false,
    )

    return NextResponse.json(omitProductCost(attendances))
  } catch (error) {
    logger.error("Failed to fetch mobile attendance:", error)
    return NextResponse.json({ error: "No se pudo consultar la asistencia" }, { status: 500 })
  }
}