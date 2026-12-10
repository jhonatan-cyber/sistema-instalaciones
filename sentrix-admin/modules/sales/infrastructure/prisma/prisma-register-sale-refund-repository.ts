import type { PrismaClient } from "@prisma/client"
import type { Prisma } from "@prisma/client"
import { adjustProductStockWithPrisma } from "@/modules/inventory/interface/api/adjust-product-stock"
import { SalesDomainError } from "../../domain/errors"
import {
  assertRefundAmountWithinSaleCash,
  assertRefundItemsWithinAvailable,
  buildRefundCashMetadataUpdate,
  buildSaleRefundRecord,
  type RegisterSaleRefundInput,
  type SaleRefundMetadata,
} from "../../domain/refund-sale"
import type { RegisterSaleRefundRepository } from "../../application/ports/register-sale-refund-repository"
import { postCashMovement } from "@/modules/cash/infrastructure/prisma/cash-movement"
import { recordAuditEvent } from "@/modules/audit/infrastructure/prisma/audit-event"

export class PrismaRegisterSaleRefundRepository
  implements RegisterSaleRefundRepository
{
  constructor(private readonly prisma: PrismaClient) {}

  async register(input: RegisterSaleRefundInput) {
    const saleId = input.saleId as string
    const amount = Number(input.amount)
    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        branch: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    })

    if (!sale) {
      throw new SalesDomainError("Venta no encontrada", 404)
    }

    const movementKey = input.idempotencyKey
      ? `refund:${saleId}:${input.idempotencyKey}`
      : `refund:${saleId}:legacy:${amount}`
    const duplicate = await this.prisma.cashMovement.findUnique({
      where: { idempotencyKey: movementKey },
    })
    if (duplicate) {
      return {
        success: true,
        duplicate: true,
        refund: buildSaleRefundRecord({
          saleId,
          clientName: sale.clientName,
          amount,
          reason: input.reason,
          notes: input.notes,
          paymentMethod: sale.paymentMethod,
          items: input.items,
        }),
        cashRecord: null,
      }
    }

    assertRefundAmountWithinSaleCash(amount, {
      total: Number(sale.total),
      paymentMethod: sale.paymentMethod,
      payments: (sale.payments as { method: string; amount: number }[] | null) ?? undefined,
    })

    const openCashRecord = await this.prisma.cashRecord.findFirst({
      where: {
        branchId: sale.branchId,
        status: "open",
        closedAt: null,
      },
    })

    if (!openCashRecord) {
      throw new SalesDomainError("No hay una caja abierta para esta sucursal")
    }

    const existingMetadata = (openCashRecord.metadata as SaleRefundMetadata | null) ?? {}
    const previousMovements = await this.prisma.cashMovement.findMany({
      where: { referenceType: "refund", referenceId: saleId, status: "posted" },
      select: { amount: true, metadata: true },
    })
    const previousRefunds = previousMovements.map((movement) => ({
      id: "ledger",
      saleId,
      clientName: sale.clientName || "Cliente",
      amount: Number(movement.amount),
      reason: "",
      notes: "",
      timestamp: "",
      originalPaymentMethod: sale.paymentMethod,
      items: ((movement.metadata as { items?: Array<{ productId: string; quantity: number }> } | null)?.items ?? []),
    }))
    const alreadyRefunded = previousMovements.reduce(
      (sum, movement) => sum + Number(movement.amount),
      0,
    )
    assertRefundAmountWithinSaleCash(alreadyRefunded + amount, {
      total: Number(sale.total),
      paymentMethod: sale.paymentMethod,
      payments: (sale.payments as { method: string; amount: number }[] | null) ?? undefined,
    })

    const refundItems = input.items ?? []
    assertRefundItemsWithinAvailable(refundItems, sale.items, previousRefunds)

    const refund = buildSaleRefundRecord({
      saleId: sale.id,
      clientName: sale.clientName,
      amount,
      reason: input.reason,
      notes: input.notes,
      paymentMethod: sale.paymentMethod,
      items: refundItems,
    })

    const updatedCashRecord = await this.prisma.$transaction(async (tx) => {
      for (const item of refundItems) {
        await adjustProductStockWithPrisma(tx, {
          productId: item.productId,
          delta: item.quantity,
        })
      }

      const metadata = buildRefundCashMetadataUpdate(
        existingMetadata,
        amount,
        refund,
      )

      // El reembolso es una salida de caja: se registra en el ledger con la
      // misma idempotencia por monto que usan ventas y compras.
      await postCashMovement(tx, {
        idempotencyKey: movementKey,
        type: "refund",
        direction: "OUT",
        amount,
        paymentMethod: sale.paymentMethod || "efectivo",
        cashRecordId: openCashRecord.id,
        branchId: sale.branchId,
        userId: sale.sellerUserId,
        referenceType: "refund",
        referenceId: saleId,
        metadata: {
          reason: input.reason ?? null,
          items: refundItems,
        } as unknown as Prisma.InputJsonValue,
      })

      await recordAuditEvent(tx, {
        entityType: "sale", entityId: saleId, action: "partial_refund",
        userId: sale.sellerUserId, after: refund,
        metadata: { amount, items: refundItems }, correlationId: input.idempotencyKey,
      })

      return tx.cashRecord.update({
        where: { id: openCashRecord.id },
        data: {
          cashExpenses: {
            increment: amount,
          },
          cashIncome: {
            decrement: amount,
          },
          closingBalance: {
            decrement: amount,
          },
          metadata: metadata as Prisma.InputJsonValue,
        },
      })
    })

    return {
      success: true,
      refund,
      cashRecord: updatedCashRecord,
    }
  }
}
