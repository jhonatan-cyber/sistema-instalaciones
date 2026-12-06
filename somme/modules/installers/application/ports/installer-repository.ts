import type { InstallerInput } from "../../domain/installer"

export interface BranchInfo {
  id: string
  name: string
  address: string | null
  phone: string | null
  email: string | null
  active: boolean
}

export interface InstallerResponse {
  id: string
  ci: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  address: string | null
  image: string | null
  status: string
  roleId: string | null
  role: string | null
  branchId: string | null
  branch: BranchInfo | null
  createdAt: string
}

export interface ListInstallerRepository {
  list(): Promise<InstallerResponse[]>
}

export interface GetInstallerRepository {
  getById(id: string): Promise<InstallerResponse | null>
}