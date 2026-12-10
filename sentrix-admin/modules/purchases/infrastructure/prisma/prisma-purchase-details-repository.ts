import type { PrismaClient } from "@prisma/client"
import type { PurchaseDetailsRepository } from "../../application/ports/purchase-details-repository"
import { presentPurchase } from "../../interface/presenters/purchase-response"

export class PrismaPurchaseDetailsRepository implements PurchaseDetailsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getById(id: string) {
    const purchase = await this.prisma.purchase.findUnique({
      where: { id },
      include: {
        supplier: true,
        buyer: true,
        branch: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
      },
    })

    return purchase ? presentPurchase(purchase) : null
  }
}
