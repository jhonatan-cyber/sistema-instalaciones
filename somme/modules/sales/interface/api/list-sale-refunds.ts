import { ListSaleRefundsUseCase } from "../../application/use-cases/list-sale-refunds"
import { PrismaSaleRefundQueryRepository } from "../../infrastructure/prisma/prisma-sale-refund-query-repository"

type SalesDbClient = ConstructorParameters<typeof PrismaSaleRefundQueryRepository>[0]

export async function listSaleRefundsWithPrisma(
  prisma: SalesDbClient,
  filters: { saleId?: string | null; cashRecordId?: string | null },
) {
  const repository = new PrismaSaleRefundQueryRepository(prisma)
  const useCase = new ListSaleRefundsUseCase(repository)

  return useCase.execute(filters)
}
