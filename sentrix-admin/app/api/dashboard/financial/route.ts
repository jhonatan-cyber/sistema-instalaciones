import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { getDashboardFinancialSummaryWithPrisma } from "@/modules/reports/interface/api/get-dashboard-financial-summary"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "dashboard", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const searchParams = new URL(request.url).searchParams
    const { prisma } = await import("@/lib/prisma")

    const summary = await getDashboardFinancialSummaryWithPrisma(prisma, {
      expensesStart: searchParams.get("expensesStart") || "",
      expensesEnd: searchParams.get("expensesEnd") || "",
      expensesBranch: searchParams.get("expensesBranch") || "all",
      inventoryBranch: searchParams.get("inventoryBranch") || "all",
      salesBranch: searchParams.get("salesBranch") || "all",
      salesStart: searchParams.get("salesStart") || "",
      salesEnd: searchParams.get("salesEnd") || "",
    })

    return NextResponse.json(summary)
  } catch {
    return NextResponse.json(
      { error: "Error al obtener datos financieros" },
      { status: 500 },
    )
  }
}
