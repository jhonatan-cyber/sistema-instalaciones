import { logger } from "@/lib/server/logger";
import { NextRequest, NextResponse } from "next/server"
import { unstable_cache } from "next/cache"
import { requirePermission, isPermissionError } from "@/lib/api-permissions"
import { getDashboardStatsWithPrisma } from "@/modules/reports/interface/api/get-dashboard-stats"
const getCachedDashboardStats = unstable_cache(
  async () => {
    const { prisma } = await import("@/lib/prisma")
    return getDashboardStatsWithPrisma(prisma)
  },
  ["dashboard-stats-snapshot"],
  { revalidate: 60 },
)

export async function GET(request: NextRequest) {
  try {
    const permissionCheck = await requirePermission(request, "dashboard", "view")
    if (isPermissionError(permissionCheck)) {
      return permissionCheck
    }

    const snapshot = await getCachedDashboardStats()
    return NextResponse.json(snapshot)
  } catch (error) {
    logger.error("Failed to fetch dashboard statistics:", error)
    return NextResponse.json(
      { error: "Failed to fetch dashboard statistics" },
      { status: 500 },
    )
  }
}
