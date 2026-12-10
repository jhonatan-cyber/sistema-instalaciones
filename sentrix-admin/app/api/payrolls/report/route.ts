import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextRequest, NextResponse } from "next/server"
import { reportPayrollsWithPrisma } from "@/modules/payrolls/interface/api/payrolls"

export async function GET(request: NextRequest) {
  const access = await requirePermission(request, "payrolls", "view");
  if (isPermissionError(access)) return access;

  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const status = searchParams.get("status")

    const report = await reportPayrollsWithPrisma({
      startDate,
      endDate,
      status,
    });
    return NextResponse.json(report)
  } catch {
    return NextResponse.json(
      { error: "Failed to generate payroll report" },
      { status: 500 },
    )
  }
}
