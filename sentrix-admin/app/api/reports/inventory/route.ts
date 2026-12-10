import { NextRequest, NextResponse } from "next/server"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { getReportsInventoryWithPrisma } from "@/modules/reports/interface/api/get-reports-inventory"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "reports", "view")
    if (isPermissionError(permissionCheck)) return permissionCheck

    const searchParams = new URL(request.url).searchParams
    const { prisma } = await import("@/lib/prisma")

    const report = await getReportsInventoryWithPrisma(prisma, {
      branchId: searchParams.get("branchId"),
      categoryId: searchParams.get("categoryId"),
      compare: searchParams.get("compare") === "true",
    })

    return NextResponse.json(report)
  } catch {
    return NextResponse.json(
      { error: "Error al obtener reporte de inventario" },
      { status: 500 },
    )
  }
}
