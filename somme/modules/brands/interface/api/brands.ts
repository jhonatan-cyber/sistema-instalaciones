import type { BrandResponse } from "../../application/ports/brand-repository"
import {
  ListBrandsUseCase,
  GetBrandUseCase,
  CreateBrandUseCase,
  UpdateBrandUseCase,
  DeleteBrandUseCase,
  ToggleBrandUseCase,
} from "../../application/use-cases/brand-use-cases"
import {
  PrismaListBrandRepository,
  PrismaGetBrandRepository,
  PrismaCreateBrandRepository,
  PrismaUpdateBrandRepository,
  PrismaDeleteBrandRepository,
  PrismaToggleBrandRepository,
} from "../../infrastructure/prisma/prisma-brand-repository"

const listUseCase = new ListBrandsUseCase(new PrismaListBrandRepository())
const getUseCase = new GetBrandUseCase(new PrismaGetBrandRepository())
const createUseCase = new CreateBrandUseCase(new PrismaCreateBrandRepository())
const updateUseCase = new UpdateBrandUseCase(new PrismaUpdateBrandRepository())
const deleteUseCase = new DeleteBrandUseCase(new PrismaDeleteBrandRepository())
const toggleUseCase = new ToggleBrandUseCase(new PrismaToggleBrandRepository())

export async function listBrandsWithPrisma(active?: boolean, search?: string): Promise<BrandResponse[]> {
  return listUseCase.execute(active, search)
}

export async function getBrandWithPrisma(id: string): Promise<BrandResponse | null> {
  return getUseCase.execute(id)
}

export async function createBrandWithPrisma(input: unknown): Promise<BrandResponse> {
  return createUseCase.execute(input)
}

export async function updateBrandWithPrisma(id: string, input: unknown): Promise<BrandResponse> {
  return updateUseCase.execute(id, input)
}

export async function deleteBrandWithPrisma(id: string): Promise<void> {
  return deleteUseCase.execute(id)
}

export async function toggleBrandWithPrisma(id: string, active: boolean): Promise<BrandResponse> {
  return toggleUseCase.execute(id, active)
}