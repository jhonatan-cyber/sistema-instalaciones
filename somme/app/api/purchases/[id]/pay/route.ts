import { NextRequest, NextResponse } from "next/server"
import { isPermissionError, requirePermission } from "@/lib/api-permissions"
import { PurchaseDomainError } from "@/modules/purchases/domain/errors"
import { assertValidTransition } from "@/modules/purchases/domain/purchase-state-machine"
import { postCashMovement } from "@/modules/cash/infrastructure/prisma/cash-movement"
import { recordAuditEvent } from "@/modules/audit/infrastructure/prisma/audit-event"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const permission = await requirePermission(request, "purchases", "edit")
    if (isPermissionError(permission)) return permission
    const { id } = await params
    const { prisma } = await import("@/lib/prisma")
    const result = await prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.findUnique({ where: { id } })
      if (!purchase) throw new PurchaseDomainError("Compra no encontrada", 404)
      if (purchase.status === "pagada" || purchase.status === "finalizado") {
        return { purchase, duplicate: true }
      }
      assertValidTransition(purchase.status, "pagada")
      const cashRecord = await tx.cashRecord.findFirst({
        where: { branchId: purchase.branchId, status: "open", closedAt: null },
      })
      if (!cashRecord) throw new PurchaseDomainError("No hay una caja abierta para pagar esta compra")
      await postCashMovement(tx, {
        idempotencyKey: `purchase:${purchase.id}:payment`,
        type: "purchase",
        direction: "OUT",
        amount: Number(purchase.total),
        paymentMethod: purchase.paymentMethod,
        cashRecordId: cashRecord.id,
        branchId: purchase.branchId,
        userId: purchase.buyerUserId,
        referenceType: "purchase",
        referenceId: purchase.id,
        metadata: { paidAt: new Date().toISOString() },
      })
      const updated = await tx.purchase.update({ where: { id }, data: { status: "pagada" } })
      await recordAuditEvent(tx, {
        entityType: "purchase", entityId: id, action: "pay", userId: purchase.buyerUserId,
        before: { status: purchase.status }, after: { status: updated.status },
        metadata: { amount: Number(purchase.total), paymentMethod: purchase.paymentMethod },
      })
      return { purchase: updated, duplicate: false }
    }, { isolationLevel: "Serializable" })
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof PurchaseDomainError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    return NextResponse.json({ error: "Error al pagar la compra" }, { status: 500 })
  }
}
