import {
  PrismaQuotationQueryRepository,
  PrismaCreateQuotationRepository,
} from "../../infrastructure/prisma/prisma-quotation-repository"
import { ListQuotationsUseCase, CreateQuotationUseCase } from "../../application/use-cases/quotation-use-cases"
import type { ListQuotationsFilters } from "../../application/ports/quotation-repository"

const queryRepository = new PrismaQuotationQueryRepository()
const createRepository = new PrismaCreateQuotationRepository()

const listQuotationsUseCase = new ListQuotationsUseCase(queryRepository)
const createQuotationUseCase = new CreateQuotationUseCase(createRepository)

export async function listQuotationsWithPrisma(filters: ListQuotationsFilters) {
  return listQuotationsUseCase.execute(filters)
}

export async function createQuotationWithPrisma(input: unknown) {
  return createQuotationUseCase.execute(input)
}