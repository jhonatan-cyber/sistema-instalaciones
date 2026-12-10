import {
  ListStockEntriesUseCase,
  GetStockEntryByIdUseCase,
  CreateStockEntryUseCase,
} from "../../application/use-cases/stock-entry-use-cases"
import {
  PrismaStockEntryQueryRepository,
  PrismaStockEntryByIdRepository,
  PrismaStockEntryCreateRepository,
} from "../../infrastructure/prisma/prisma-stock-entry-repository"

const queryRepository = new PrismaStockEntryQueryRepository()
const byIdRepository = new PrismaStockEntryByIdRepository()
const createRepository = new PrismaStockEntryCreateRepository()

const listStockEntriesUseCase = new ListStockEntriesUseCase(queryRepository)
const getStockEntryByIdUseCase = new GetStockEntryByIdUseCase(byIdRepository)
const createStockEntryUseCase = new CreateStockEntryUseCase(createRepository)

export async function listStockEntriesWithPrisma(params: { page?: number; limit?: number }) {
  return listStockEntriesUseCase.execute(params)
}

export async function getStockEntryByIdWithPrisma(id: string) {
  return getStockEntryByIdUseCase.execute(id)
}

export async function createStockEntryWithPrisma(input: unknown) {
  return createStockEntryUseCase.execute(input)
}