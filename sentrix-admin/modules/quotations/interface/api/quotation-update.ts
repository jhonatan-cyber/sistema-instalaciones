import { PrismaUpdateQuotationRepository } from "../../infrastructure/prisma/prisma-quotation-repository"
import { UpdateQuotationUseCase } from "../../application/use-cases/quotation-use-cases"
import type { UpdateQuotationInput } from "../../domain/quotation"

const updateRepository = new PrismaUpdateQuotationRepository()

const updateQuotationUseCase = new UpdateQuotationUseCase({
  update: (id, input) => updateRepository.update(id, input),
})

export async function updateQuotationWithPrisma(id: string, input: UpdateQuotationInput) {
  return updateQuotationUseCase.execute(id, input)
}