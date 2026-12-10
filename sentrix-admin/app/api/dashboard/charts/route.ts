import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { getDashboardChartsWithPrisma } from "@/modules/reports/interface/api/get-dashboard-charts"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "dashboard", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const searchParams = new URL(request.url).searchParams
    const { prisma } = await import("@/lib/prisma")
    const charts = await getDashboardChartsWithPrisma(prisma, {
      period: searchParams.get("period"),
    })

    return NextResponse.json(charts)
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch dashboard charts data" },
      { status: 500 },
    )
  }
}
