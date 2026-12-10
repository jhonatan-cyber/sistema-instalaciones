import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { getReportsSalesWithPrisma } from "@/modules/reports/interface/api/get-reports-sales"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "reports", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const searchParams = new URL(request.url).searchParams
    const { prisma } = await import("@/lib/prisma")

    const report = await getReportsSalesWithPrisma(prisma, {
      startDate: searchParams.get("startDate") || "",
      endDate: searchParams.get("endDate") || "",
      branchId: searchParams.get("branchId"),
      compare: searchParams.get("compare") === "true",
      compareStartDate: searchParams.get("compareStartDate"),
      compareEndDate: searchParams.get("compareEndDate"),
    })

    return NextResponse.json(report)
  } catch {
    return NextResponse.json(
      { error: "Error al obtener reporte de ventas" },
      { status: 500 },
    )
  }
}
