import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { BranchAccessError } from "@/lib/server/branch-access"
import { logger } from "@/lib/server/logger"
import { prisma } from "@/lib/prisma"
import { CashDomainError } from "@/modules/cash/domain/errors"
import { createCashWithdrawalWithPrisma } from "@/modules/cash/interface/api/create-cash-withdrawal"
import { resolveMobileBranchId } from "../../../_lib/branch-access"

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
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Datos de retiro inválidos" }, { status: 400 })
    }

    const input = body as Record<string, unknown>
    const amount = Number(input.amount)
    if (
      input.amount === undefined ||
      input.amount === null ||
      input.amount === "" ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      (typeof input.reason !== "string") ||
      (typeof input.idempotencyKey !== "string") ||
      (input.notes !== undefined && input.notes !== null && typeof input.notes !== "string")
    ) {
      return NextResponse.json({ error: "Datos de retiro inválidos" }, { status: 400 })
    }

    const { id: cashRecordId } = await context.params
    const cashRecord = await prisma.cashRecord.findUnique({
      where: { id: cashRecordId },
      select: { id: true, branchId: true },
    })
    if (!cashRecord) return NextResponse.json({ error: "Registro de caja no encontrado" }, { status: 404 })
    if (!cashRecord.branchId) {
      return NextResponse.json({ error: "La caja no está asociada a una sucursal" }, { status: 400 })
    }

    const branchId = await resolveMobileBranchId(access, cashRecord.branchId)
    if (!branchId || branchId !== cashRecord.branchId) {
      return NextResponse.json({ error: "No tienes acceso a esta caja" }, { status: 403 })
    }

    const withdrawal = await createCashWithdrawalWithPrisma(prisma, {
      cashRecordId,
      branchId,
      userId: access.userId,
      amount,
      reason: input.reason,
      notes: typeof input.notes === "string" ? input.notes : null,
      idempotencyKey: input.idempotencyKey,
    })

    return NextResponse.json(withdrawal, { status: 201 })
  } catch (error) {
    if (error instanceof BranchAccessError || error instanceof CashDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    logger.error("Failed to create mobile cash withdrawal:", error)
    return NextResponse.json({ error: "No se pudo registrar el retiro" }, { status: 500 })
  }
}