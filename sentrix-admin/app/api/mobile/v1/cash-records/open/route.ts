import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { getOpenCashRecordWithPrisma } from "@/modules/cash/interface/api/get-open-cash-record"
import { resolveMobileBranchId } from "../../_lib/branch-access"
import { omitProductCost } from "../../_lib/products"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const access = await requirePermission(request, "cash", "view")
    if (isPermissionError(access)) return access

    const requestedBranchId = new URL(request.url).searchParams.get("branchId")
    const branchId = await resolveMobileBranchId(access, requestedBranchId)
    if (!branchId) {
      return NextResponse.json({ error: "Selecciona una sucursal" }, { status: 400 })
    }

    const { prisma } = await import("@/lib/prisma")
    const cashRecord = await getOpenCashRecordWithPrisma(prisma, { branchId })
    return NextResponse.json(omitProductCost(cashRecord))
  } catch (error) {
    if (error instanceof BranchAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to fetch mobile open cash register:", error)
    return NextResponse.json({ error: "No se pudo consultar la caja abierta" }, { status: 500 })
  }
}