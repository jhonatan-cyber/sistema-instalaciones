import type { PrismaClient } from "@prisma/client"
import { SalesDomainError } from "../../domain/errors"
import {
  assertValidSaleInstallationStatus,
  buildSaleInstallationStatusUpdate,
  shouldCreateInstallationCommission,
  type SaleInstallationStatus,
} from "../../domain/update-sale-installation"
import type { UpdateSaleInstallationRepository } from "../../application/ports/update-sale-installation-repository"

export class PrismaUpdateSaleInstallationRepository
  implements UpdateSaleInstallationRepository
{
  constructor(private readonly prisma: PrismaClient) {}

  async updateStatus(input: { saleId: string; status: string }) {
    assertValidSaleInstallationStatus(input.status)

    const currentSale = await this.prisma.sale.findUnique({
      where: { id: input.saleId },
      include: {
        commissions: true,
      },
    })

    if (!currentSale) {
      throw new SalesDomainError("Venta no encontrada", 404)
    }

    const updatedSale = await this.prisma.sale.update({
      where: { id: input.saleId },
      data: buildSaleInstallationStatusUpdate(input.status as SaleInstallationStatus),
    })

    const existingInstallationCommission = currentSale.commissions.find(
      (commission) => commission.type === "installation",
    )

    if (
      shouldCreateInstallationCommission({
        nextStatus: input.status as SaleInstallationStatus,
        installerId: currentSale.installerId,
        installerCommission: Number(currentSale.installerCommission),
        existingInstallationCommission: Boolean(existingInstallationCommission),
      })
    ) {
      await this.prisma.commission.create({
        data: {
          userId: currentSale.installerId as string,
          saleId: currentSale.id,
          amount: Number(currentSale.installerCommission),
          percentage: 0,
          type: "installation",
          date: new Date(),
          status: "pendiente",
        },
      })
    }

    return updatedSale
  }
}
