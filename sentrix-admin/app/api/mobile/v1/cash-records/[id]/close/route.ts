import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { prisma } from "@/lib/prisma"
import { CashDomainError } from "@/modules/cash/domain/errors"
import {
  closeCashRecordWithPrisma,
  previewCashRecordClosureWithPrisma,
} from "@/modules/cash/interface/api/close-cash-record"
import { resolveMobileBranchId } from "../../../_lib/branch-access"
import { omitProductCost } from "../../../_lib/products"

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requirePermission(request, "cash", "view")
    if (isPermissionError(access)) return access

    const { id: cashRecordId } = await context.params
    const cashRecord = await prisma.cashRecord.findUnique({
      where: { id: cashRecordId },
      select: { id: true, branchId: true },
    })
    if (!cashRecord) {
      return NextResponse.json({ error: "Registro de caja no encontrado" }, { status: 404 })
    }

    const branchId = await resolveMobileBranchId(access, cashRecord.branchId)
    if (!branchId || branchId !== cashRecord.branchId) {
      return NextResponse.json({ error: "No tienes acceso a esta caja" }, { status: 403 })
    }

    const reconciliation = await previewCashRecordClosureWithPrisma(prisma, cashRecordId)
    return NextResponse.json(omitProductCost(reconciliation))
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to preview mobile cash register closure:", error)
    return NextResponse.json({ error: "No se pudo consultar el efectivo esperado" }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requirePermission(request, "cash", "edit")
    if (isPermissionError(access)) return access

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 })
    }
    const input = body as { finalCashCount?: unknown; notes?: unknown; discrepancies?: unknown } | null
    const finalCashCount = Number(input?.finalCashCount)
    if (
      !input ||
      input.finalCashCount === undefined ||
      input.finalCashCount === null ||
      input.finalCashCount === "" ||
      !Number.isFinite(finalCashCount) ||
      finalCashCount < 0 ||
      (input.notes !== undefined && typeof input.notes !== "string") ||
      (input.discrepancies !== undefined && !Array.isArray(input.discrepancies))
    ) {
      return NextResponse.json({ error: "Monto final de caja inválido" }, { status: 400 })
    }

    const { id: cashRecordId } = await context.params
    const cashRecord = await prisma.cashRecord.findUnique({
      where: { id: cashRecordId },
      select: { id: true, branchId: true },
    })
    if (!cashRecord) {
      return NextResponse.json({ error: "Registro de caja no encontrado" }, { status: 404 })
    }

    const branchId = await resolveMobileBranchId(access, cashRecord.branchId)
    if (!branchId || branchId !== cashRecord.branchId) {
      return NextResponse.json({ error: "No tienes acceso a esta caja" }, { status: 403 })
    }

    const closed = await closeCashRecordWithPrisma(prisma, {
      cashRecordId,
      finalCashCount,
      notes: typeof input.notes === "string" ? input.notes : null,
      discrepancies: Array.isArray(input.discrepancies) ? input.discrepancies : [],
      closedByUserId: access.userId,
      closedByLabel: access.userId,
    })

    return NextResponse.json(omitProductCost(closed))
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to close mobile cash register:", error)
    return NextResponse.json({ error: "No se pudo cerrar la caja" }, { status: 500 })
  }
}