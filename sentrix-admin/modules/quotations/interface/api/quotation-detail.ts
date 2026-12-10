import {
  PrismaQuotationQueryRepository,
  PrismaUpdateQuotationRepository,
} from "../../infrastructure/prisma/prisma-quotation-repository"
import {
  GetQuotationUseCase,
  DeleteQuotationUseCase,
  UpdateQuotationStatusUseCase,
} from "../../application/use-cases/quotation-use-cases"
import type { QuotationStatus } from "../../domain/quotation"

const queryRepository = new PrismaQuotationQueryRepository()
const updateRepository = new PrismaUpdateQuotationRepository()

const getQuotationUseCase = new GetQuotationUseCase(queryRepository)
const deleteQuotationUseCase = new DeleteQuotationUseCase({
  delete: (id) => updateRepository.delete(id),
  getById: async (id) => {
    const q = await queryRepository.getById(id)
    return q ? { convertedToSaleId: q.convertedToSaleId } : null
  },
})
const updateQuotationStatusUseCase = new UpdateQuotationStatusUseCase(updateRepository)

export async function getQuotationWithPrisma(id: string) {
  return getQuotationUseCase.execute(id)
}

export async function deleteQuotationWithPrisma(id: string) {
  return deleteQuotationUseCase.execute(id)
}

export async function updateQuotationStatusWithPrisma(id: string, status: QuotationStatus) {
  return updateQuotationStatusUseCase.execute(id, status)
}
