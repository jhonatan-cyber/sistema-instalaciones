import type { PrismaClient } from "@prisma/client"
import { SalesDomainError } from "../../domain/errors"
import type { SaleRefundMetadata } from "../../domain/refund-sale"
import type { SaleRefundQueryRepository } from "../../application/ports/sale-refund-query-repository"

export class PrismaSaleRefundQueryRepository implements SaleRefundQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async list(filters: { saleId?: string | null; cashRecordId?: string | null }) {
    if (filters.saleId) {
      return this.prisma.cashRecord.findMany({
        where: {
          metadata: {
            path: ["refunds"],
            array_contains: [{ saleId: filters.saleId }],
          },
        },
      })
    }

    const cashRecord = await this.prisma.cashRecord.findUnique({
      where: { id: filters.cashRecordId as string },
    })

    if (!cashRecord) {
      throw new SalesDomainError("Registro de caja no encontrado", 404)
    }

    const metadata = (cashRecord.metadata as SaleRefundMetadata | null) ?? {}
    return metadata.refunds || []
  }
}
