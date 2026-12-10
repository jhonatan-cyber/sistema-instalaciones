import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { getReportsFinancialWithPrisma } from "@/modules/reports/interface/api/get-reports-financial"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "reports", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const searchParams = new URL(request.url).searchParams
    const { prisma } = await import("@/lib/prisma")

    const report = await getReportsFinancialWithPrisma(prisma, {
      startDate: searchParams.get("startDate") || "",
      endDate: searchParams.get("endDate") || "",
      branchId: searchParams.get("branchId"),
      compare: searchParams.get("compare") === "true",
    })

    return NextResponse.json(report)
  } catch {
    return NextResponse.json(
      { error: "Error al obtener reporte financiero" },
      { status: 500 },
    )
  }
}
