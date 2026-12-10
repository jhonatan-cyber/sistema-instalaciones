import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextRequest, NextResponse } from "next/server"
import { calculatePayrollWithPrisma } from "@/modules/payrolls/interface/api/payrolls"

export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "payrolls", "create");
  if (isPermissionError(access)) return access;

  try {
    const body = await request.json()
    const { userId, periodStart, periodEnd } = body

    if (!userId || !periodStart || !periodEnd) {
      return NextResponse.json(
        { error: "userId, periodStart y periodEnd son requeridos" },
        { status: 400 },
      )
    }

    const result = await calculatePayrollWithPrisma({
      userId,
      periodStart,
      periodEnd,
    })

    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof Error && error.message === "User not found") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    return NextResponse.json(
      { error: "Failed to calculate payroll" },
      { status: 500 },
    )
  }
}
