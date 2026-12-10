import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { listCashRecordSalesWithPrisma } from "@/modules/cash/interface/api/list-cash-record-sales"
import { prisma } from "@/lib/prisma"
import { resolveMobileBranchId } from "../../../_lib/branch-access"
import { omitProductCost } from "../../../_lib/products"

export const dynamic = "force-dynamic"

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requirePermission(request, "cash", "view")
    if (isPermissionError(access)) return access

    const { id } = await context.params
    const record = await prisma.cashRecord.findUnique({
      where: { id },
      select: { branchId: true },
    })
    if (!record) return NextResponse.json({ error: "Registro de caja no encontrado" }, { status: 404 })

    const allowedBranchId = await resolveMobileBranchId(access, record.branchId)
    if (allowedBranchId !== record.branchId) {
      return NextResponse.json({ error: "No tienes acceso a esta caja" }, { status: 403 })
    }

    const sales = await listCashRecordSalesWithPrisma(prisma, id)
    return NextResponse.json(omitProductCost(sales))
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to fetch mobile cash record sales:", error)
    return NextResponse.json({ error: "No se pudieron cargar las ventas de caja" }, { status: 500 })
  }
}