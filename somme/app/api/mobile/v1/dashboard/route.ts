import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { getDashboardStatsWithPrisma } from "@/modules/reports/interface/api/get-dashboard-stats"
import { resolveMobileBranchId } from "../_lib/branch-access"
import { omitProductCost } from "../_lib/products"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const access = await requirePermission(request, "dashboard", "view")
    if (isPermissionError(access)) return access

    const requestedBranchId = new URL(request.url).searchParams.get("branchId")
    const branchId = await resolveMobileBranchId(
      access,
      requestedBranchId === "all" ? undefined : requestedBranchId,
    )
    const { prisma } = await import("@/lib/prisma")
    const stats = await getDashboardStatsWithPrisma(prisma, branchId)

    return NextResponse.json(omitProductCost(stats))
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    logger.error("Failed to fetch mobile dashboard statistics:", error)
    return NextResponse.json(
      { error: "No se pudo cargar el resumen del negocio" },
      { status: 500 },
    )
  }
}