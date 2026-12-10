import type { Prisma, PrismaClient } from "@prisma/client"
import { adjustProductStockWithPrisma } from "@/modules/inventory/interface/api/adjust-product-stock"
import { SalesDomainError } from "../../domain/errors"
import type { SalePayment } from "../../domain/payments"
import {
  buildCancelledSaleCashUpdate,
  buildSaleUpdateData,
  type ExistingSaleSnapshot,
  type UpdateSaleInput,
} from "../../domain/update-sale"
import type { PartialUpdateSaleRepository } from "../../application/ports/update-sale-repository"
import { presentSale } from "../../interface/presenters/sale-response"
import { replaceCashMovements, postCashMovement } from "@/modules/cash/infrastructure/prisma/cash-movement"

export class PrismaUpdateSaleRepository implements PartialUpdateSaleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async update(input: UpdateSaleInput) {
    const id = input.id as string
    const existingSale = await this.prisma.sale.findUnique({
      where: { id },
    })

    if (!existingSale) {
      throw new SalesDomainError("Venta no encontrada", 404)
    }

    const existingSnapshot: ExistingSaleSnapshot = {
      ...existingSale,
      total: Number(existingSale.total),
      payments: existingSale.payments as SalePayment[] | null | undefined,
    }
    const { updateData, shouldCancel } = buildSaleUpdateData(existingSnapshot, input)

    if (shouldCancel) {
      await this.prisma.$transaction(async (tx) => {
        const saleItems = await tx.saleItem.findMany({
          where: { saleId: id },
        })

        for (const item of saleItems) {
          await adjustProductStockWithPrisma(tx, {
            productId: item.productId,
            delta: item.quantity,
          })
        }

        await tx.sale.update({
          where: { id },
          data: updateData,
        })

        await this.applyCancellationCashUpdate(tx, {
          ...existingSale,
          total: Number(existingSale.total),
          payments: existingSale.payments as SalePayment[] | null | undefined,
          refundMethod: (input as UpdateSaleInput & { refundMethod?: string | null }).refundMethod ?? null,
        })
      })

    }

    const sale = shouldCancel
      ? await this.prisma.sale.findUnique({
          where: { id },
          include: {
            client: true,
            seller: true,
            installer: true,
            items: {
              include: {
                product: true,
                productCatalog: true,
              },
            },
            convertedFrom: true,
          },
        })
      : await this.prisma.sale.update({
          where: { id },
          data: updateData,
          include: {
            client: true,
            seller: true,
            installer: true,
            items: {
              include: {
                product: true,
                productCatalog: true,
              },
            },
            convertedFrom: true,
          },
        })

    if (!sale) {
      throw new SalesDomainError("Venta no encontrada", 404)
    }

    return presentSale(sale)
  }

  private async applyCancellationCashUpdate(
    client: Prisma.TransactionClient,
    existingSale: {
      id: string
      branchId: string | null
      clientName: string | null
      total: number
      date: Date
      paymentMethod: string | null
      payments?: SalePayment[] | null
      refundMethod?: string | null
      cashRecordId?: string | null
      sellerUserId?: string | null
    },
  ) {
    if (!existingSale.branchId) {
      return
    }

    const openCashRecord = await client.cashRecord.findFirst({
      where: {
        branchId: existingSale.branchId,
        closedAt: null,
      },
    })

    if (!openCashRecord) {
      return
    }

    const { cashUpdate, refundMethod } = buildCancelledSaleCashUpdate({
      metadata: ((openCashRecord.metadata || {}) as Record<string, unknown>) || {},
      saleId: existingSale.id,
      clientName: existingSale.clientName,
      total: existingSale.total,
      originalDate: existingSale.date,
      paymentMethod: existingSale.paymentMethod,
      payments: existingSale.payments ?? null,
      refundMethod: existingSale.refundMethod ?? null,
      timestamp: new Date().toISOString(),
    })

    await client.cashRecord.update({
      where: { id: openCashRecord.id },
      data: cashUpdate,
    })

    // La venta cancelada deja de aportar ingresos al ledger:
    // - Si sus movimientos IN viven en esta misma caja abierta, se revierten
    //   y la caja no llega nunca a consolidar ese ingreso.
    // - Si la venta era de una caja ya cerrada, aquí no hay ingreso que
    //   revertir: esta cancelación es un egreso NUEVO de hoy, así que se postea
    //   como movimiento OUT en la caja abierta actual.
    const belongsToOpenRecord = existingSale.cashRecordId === openCashRecord.id

    if (belongsToOpenRecord) {
      await replaceCashMovements(client, "sale", existingSale.id, [])
    } else {
      await postCashMovement(client, {
        idempotencyKey: `sale-cancel:${existingSale.id}:v${existingSale.total}`,
        type: "sale",
        direction: "OUT",
        amount: Number(existingSale.total),
        paymentMethod: refundMethod || "efectivo",
        cashRecordId: openCashRecord.id,
        branchId: existingSale.branchId,
        userId: existingSale.sellerUserId ?? null,
        referenceType: "sale",
        referenceId: existingSale.id,
        metadata: {
          cancellation: true,
          total: Number(existingSale.total),
          refundMethod,
          timestamp: new Date().toISOString(),
        },
      })
    }

    await client.cashRecord.update({
      where: { id: openCashRecord.id },
      data: {
        closingBalance: { decrement: existingSale.total },
      },
    })
  }
}
