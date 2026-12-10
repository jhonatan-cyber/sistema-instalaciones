import type { PrismaClient } from "@prisma/client"
import { PurchaseDomainError } from "../../domain/errors"
import type { DeletePurchaseRepository } from "../../application/ports/delete-purchase-repository"
import { revertPurchaseStockAdjustments } from "./purchase-stock-adjustments"
import { deleteStockEntriesForPurchase } from "./purchase-stock-entries"

export class PrismaDeletePurchaseRepository implements DeletePurchaseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async delete(id: string) {
    const purchase = await this.prisma.purchase.findUnique({
      where: { id },
      select: {
        items: true,
        status: true,
        total: true,
        branchId: true,
        supplierId: true,
      },
    })

    if (!purchase) {
      throw new PurchaseDomainError("Compra no encontrada", 404)
    }

    await this.prisma.$transaction(async (tx) => {
      await deleteStockEntriesForPurchase(tx, id)

      const normalizedStatus = purchase.status === "pendiente" ? "borrador" : purchase.status
      const hadEffects = normalizedStatus === "recibida" || normalizedStatus === "parcial" || normalizedStatus === "pagada" || normalizedStatus === "finalizado"

      if (hadEffects) {
        await revertPurchaseStockAdjustments(tx, purchase.items)
        await tx.supplier.update({
          where: { id: purchase.supplierId },
          data: { totalPurchases: { decrement: purchase.total } },
        })
      }

      await tx.purchase.delete({
        where: { id },
      })
    })

    return { success: true, cashRecordUpdated: false }
  }
}
