import type { Prisma, PrismaClient } from "@prisma/client"
import { adjustProductStockWithPrisma } from "@/modules/inventory/interface/api/adjust-product-stock"
import {
  allocateSalePayments,
  resolveCashIncomeField,
} from "@/modules/cash/domain/cash-income"
import { reverseCashMovements } from "@/modules/cash/infrastructure/prisma/cash-movement"
import { SalesDomainError } from "../../domain/errors"
import type { DeleteSaleRepository } from "../../application/ports/delete-sale-repository"

export class PrismaDeleteSaleRepository implements DeleteSaleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async delete(id: string) {
    const existingSale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        items: true,
      },
    })

    if (!existingSale) {
      throw new SalesDomainError("Venta no encontrada", 404)
    }

    // Fase 8: proteger eliminación física — solo borradores/pendientes sin contabilizar
    // Ventas completadas o canceladas deben anularse (reversa stock/caja/ledger) no eliminarse
    if (existingSale.status === "completada" || existingSale.status === "cancelada") {
      throw new SalesDomainError(
        "No se puede eliminar físicamente una venta completada o cancelada. Utilice la anulación para revertir stock y caja.",
        400,
      )
    }

    await this.prisma.$transaction(async (tx) => {
      if (existingSale.status !== "cancelada") {
        for (const item of existingSale.items) {
          await adjustProductStockWithPrisma(tx, {
            productId: item.productId,
            delta: item.quantity,
          })
        }
      }

      if (existingSale.status !== "cancelada" && existingSale.cashRecordId) {
        const cashRecord = await tx.cashRecord.findUnique({
          where: { id: existingSale.cashRecordId },
        })

        if (cashRecord) {
          const allocation = allocateSalePayments({
            paymentMethod: existingSale.paymentMethod,
            payments: existingSale.payments as { method: string; amount: number }[] | null,
            total: Number(existingSale.total),
          })
          let metadata: Record<string, unknown> = cashRecord.metadata as Record<string, unknown> | null ?? {}
          const legacyDeltas: Record<string, unknown> = {}
          for (const [method, amount] of Object.entries(allocation)) {
            const incomeField = resolveCashIncomeField(method)
            legacyDeltas[incomeField] = { decrement: amount }
            metadata = removeSaleFromPaymentMetadata(metadata, existingSale.id, method, amount)
          }

          await tx.cashRecord.update({
            where: { id: cashRecord.id },
            data: {
              closingBalance: { decrement: Number(existingSale.total) },
              ...legacyDeltas,
              metadata: metadata as Prisma.InputJsonValue,
            },
          })
          // Revertir ledger: los IN de esta venta dejan de contar
          await reverseCashMovements(tx, "sale", existingSale.id)
        }
      }

      await tx.saleItem.deleteMany({
        where: { saleId: id },
      })

      await tx.sale.delete({
        where: { id },
      })
    })

    return {
      message: "Venta eliminada correctamente",
    }
  }
}

function removeSaleFromPaymentMetadata(
  metadata: unknown,
  saleId: string,
  paymentMethod: string,
  amount: number,
): Record<string, unknown> {
  const meta = structuredClone((metadata as Record<string, unknown>) || {})
  const paymentMethods = {
    ...((meta.paymentMethods as Record<string, unknown>) || {}),
  }
  const bucket = paymentMethods[paymentMethod] as
    | {
        total?: number
        count?: number
        sales?: Array<{ saleId: string }>
      }
    | undefined

  if (bucket) {
    const sales = (bucket.sales || []).filter((s) => s.saleId !== saleId)
    paymentMethods[paymentMethod] = {
      total: Math.max(0, (bucket.total || 0) - amount),
      count: Math.max(0, (bucket.count || 0) - 1),
      sales,
    }

    if (sales.length === 0) {
      delete paymentMethods[paymentMethod]
    }
  }

  return { ...meta, paymentMethods }
}
