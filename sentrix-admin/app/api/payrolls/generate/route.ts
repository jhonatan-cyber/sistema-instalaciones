import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextRequest, NextResponse } from "next/server"
import { generatePayrollsWithPrisma } from "@/modules/payrolls/interface/api/payrolls"

export async function POST(request: NextRequest) {
  const access = await requirePermission(request, "payrolls", "create");
  if (isPermissionError(access)) return access;

  try {
    const body = await request.json()
    const { periodStart, periodEnd, userIds, bonuses, deductions } = body

    if (!periodStart || !periodEnd) {
      return NextResponse.json(
        { error: "periodStart y periodEnd son requeridos" },
        { status: 400 },
      )
    }

    const payrolls = await generatePayrollsWithPrisma({
      periodStart,
      periodEnd,
      userIds: Array.isArray(userIds) ? userIds : undefined,
      bonuses: typeof bonuses === "number" ? bonuses : undefined,
      deductions: typeof deductions === "number" ? deductions : undefined,
    })

    return NextResponse.json(
      {
        message: `Se generaron ${payrolls.length} planillas`,
        payrolls,
      },
      { status: 201 },
    )
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "No se encontraron usuarios activos"
    ) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    return NextResponse.json(
      { error: "Failed to generate payrolls" },
      { status: 500 },
    )
  }
}
