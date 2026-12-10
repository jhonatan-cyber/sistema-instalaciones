import { RegisterSaleIncomeUseCase } from "../../application/use-cases/register-sale-income"
import { PrismaRegisterSaleIncomeRepository } from "../../infrastructure/prisma/prisma-register-sale-income-repository"
import type { SalePaymentInput } from "../../domain/cash-income"

type CashDbClient = ConstructorParameters<typeof PrismaRegisterSaleIncomeRepository>[0]

export async function registerSaleIncomeWithPrisma(
  prisma: CashDbClient,
  input: {
    cashRecordId: string
    paymentMethod?: string | null
    payments?: SalePaymentInput[] | null
    total: number
    saleId: string
    clientName: string
    timestamp: string
  },
) {
  const repository = new PrismaRegisterSaleIncomeRepository(prisma)
  const useCase = new RegisterSaleIncomeUseCase(repository)

  return useCase.execute(input)
}
