import { requirePermission, isPermissionError } from "@/lib/api-permissions";
import { NextRequest, NextResponse } from "next/server"
import { getAttendanceSummaryWithPrisma } from "@/modules/attendances/interface/api/attendances"

export async function GET(request: NextRequest) {
  const access = await requirePermission(request, "attendance", "view");
  if (isPermissionError(access)) return access;

  try {
    const { searchParams } = new URL(request.url)
    const summary = await getAttendanceSummaryWithPrisma({
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
      userId: searchParams.get("userId") || undefined,
    })

    return NextResponse.json(summary)
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch attendance summary" },
      { status: 500 },
    )
  }
}
