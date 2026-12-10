// Repository interfaces for Branch module

import type { BranchInput } from "../../domain/branch"

export interface BranchResponse {
  id: string
  name: string
  address: string | null
  phone: string | null
  email: string | null
  type: string
  active: boolean
  createdAt: string
  updatedAt?: string
}

export interface ListBranchRepository {
  list(params: { search?: string; type?: string }): Promise<{ data: BranchResponse[]; count: number }>
}

export interface GetBranchRepository {
  getById(id: string): Promise<BranchResponse | null>
}

export interface CreateBranchRepository {
  create(input: BranchInput): Promise<BranchResponse>
}

export interface UpdateBranchRepository {
  update(id: string, input: Partial<BranchInput>): Promise<BranchResponse>
  getById(id: string): Promise<BranchResponse | null>
}

export interface ToggleBranchRepository {
  toggleActive(id: string, active: boolean): Promise<BranchResponse>
  getById(id: string): Promise<BranchResponse | null>
}

export interface DeleteBranchRepository {
  delete(id: string): Promise<void>
  getById(id: string): Promise<BranchResponse | null>
}