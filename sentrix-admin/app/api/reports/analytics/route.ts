import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { getReportsAnalyticsWithPrisma } from "@/modules/reports/interface/api/get-reports-analytics"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "reports", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const searchParams = new URL(request.url).searchParams
    const { prisma } = await import("@/lib/prisma")

    const analytics = await getReportsAnalyticsWithPrisma(prisma, {
      startDate: searchParams.get("startDate") || "",
      endDate: searchParams.get("endDate") || "",
      branchId: searchParams.get("branchId"),
    })

    return NextResponse.json(analytics)
  } catch {
    return NextResponse.json({ error: "Error al obtener analytics" }, { status: 500 })
  }
}
