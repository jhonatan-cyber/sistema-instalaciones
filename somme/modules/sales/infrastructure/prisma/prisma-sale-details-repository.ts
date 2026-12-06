import type { PrismaClient } from "@prisma/client"
import type { SaleDetailsRepository } from "../../application/ports/sale-details-repository"
import { presentSale } from "../../interface/presenters/sale-response"

export class PrismaSaleDetailsRepository implements SaleDetailsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getById(id: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        client: true,
        seller: true,
        installer: true,
        branch: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
        convertedFrom: true,
      },
    })

    return sale ? presentSale(sale) : null
  }
}
