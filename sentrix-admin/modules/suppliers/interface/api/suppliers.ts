


import {
  ListSuppliersUseCase,
  GetSupplierUseCase,
  CreateSupplierUseCase,
  UpdateSupplierUseCase,
  ToggleSupplierActiveUseCase,
  DeleteSupplierUseCase,
} from "../../application/use-cases/supplier-use-cases"
import {
  PrismaListSupplierRepository,
  PrismaGetSupplierRepository,
  PrismaCreateSupplierRepository,
  PrismaUpdateSupplierRepository,
  PrismaToggleSupplierRepository,
  PrismaDeleteSupplierRepository,
} from "../../infrastructure/prisma/prisma-supplier-repository"
import type { SupplierResponse } from "../../application/ports/supplier-repository"


const listRepository = new PrismaListSupplierRepository()
const getRepository = new PrismaGetSupplierRepository()
const createRepository = new PrismaCreateSupplierRepository()
const updateRepository = new PrismaUpdateSupplierRepository()
const toggleRepository = new PrismaToggleSupplierRepository()
const deleteRepository = new PrismaDeleteSupplierRepository()


const listSuppliersUseCase = new ListSuppliersUseCase(listRepository)
const getSupplierUseCase = new GetSupplierUseCase(getRepository)
const createSupplierUseCase = new CreateSupplierUseCase(createRepository)
const updateSupplierUseCase = new UpdateSupplierUseCase(updateRepository)
const toggleSupplierActiveUseCase = new ToggleSupplierActiveUseCase(toggleRepository)
const deleteSupplierUseCase = new DeleteSupplierUseCase(deleteRepository)



export async function listSuppliers(params: { search?: string }): Promise<SupplierResponse[]> {
  return listSuppliersUseCase.execute(params)
}

export async function getSupplier(id: string): Promise<SupplierResponse> {
  return getSupplierUseCase.execute(id)
}

export async function createSupplier(input: unknown): Promise<SupplierResponse> {
  return createSupplierUseCase.execute(input)
}

export async function updateSupplier(id: string, input: unknown): Promise<SupplierResponse> {
  return updateSupplierUseCase.execute(id, input)
}

export async function toggleSupplierActive(id: string, active: boolean): Promise<SupplierResponse> {
  return toggleSupplierActiveUseCase.execute(id, active)
}

export async function deleteSupplier(id: string): Promise<void> {
  return deleteSupplierUseCase.execute(id)
}


export type { SupplierResponse } from "../../application/ports/supplier-repository"