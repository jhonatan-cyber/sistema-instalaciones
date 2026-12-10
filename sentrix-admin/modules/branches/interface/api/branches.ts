


import {
  ListBranchesUseCase,
  GetBranchUseCase,
  CreateBranchUseCase,
  UpdateBranchUseCase,
  ToggleBranchActiveUseCase,
  DeleteBranchUseCase,
} from "../../application/use-cases/branch-use-cases"
import {
  PrismaListBranchRepository,
  PrismaGetBranchRepository,
  PrismaCreateBranchRepository,
  PrismaUpdateBranchRepository,
  PrismaToggleBranchRepository,
  PrismaDeleteBranchRepository,
} from "../../infrastructure/prisma/prisma-branch-repository"
import type { BranchResponse } from "../../application/ports/branch-repository"


const listRepository = new PrismaListBranchRepository()
const getRepository = new PrismaGetBranchRepository()
const createRepository = new PrismaCreateBranchRepository()
const updateRepository = new PrismaUpdateBranchRepository()
const toggleRepository = new PrismaToggleBranchRepository()
const deleteRepository = new PrismaDeleteBranchRepository()


const listBranchesUseCase = new ListBranchesUseCase(listRepository)
const getBranchUseCase = new GetBranchUseCase(getRepository)
const createBranchUseCase = new CreateBranchUseCase(createRepository)
const updateBranchUseCase = new UpdateBranchUseCase(updateRepository)
const toggleBranchActiveUseCase = new ToggleBranchActiveUseCase(toggleRepository)
const deleteBranchUseCase = new DeleteBranchUseCase(deleteRepository)



export async function listBranches(params: { search?: string; type?: string }): Promise<{ data: BranchResponse[]; count: number }> {
  return listBranchesUseCase.execute(params)
}

export async function getBranch(id: string): Promise<BranchResponse> {
  return getBranchUseCase.execute(id)
}

export async function createBranch(input: unknown): Promise<BranchResponse> {
  return createBranchUseCase.execute(input)
}

export async function updateBranch(id: string, input: unknown): Promise<BranchResponse> {
  return updateBranchUseCase.execute(id, input)
}

export async function toggleBranchActive(id: string, active: boolean): Promise<BranchResponse> {
  return toggleBranchActiveUseCase.execute(id, active)
}

export async function deleteBranch(id: string): Promise<void> {
  return deleteBranchUseCase.execute(id)
}


export type { BranchResponse } from "../../application/ports/branch-repository"