import type { CommissionCreateInput, CommissionListParams } from "../../domain/commission"

export type { CommissionCreateInput, CommissionListParams }

export interface CommissionUserSummary {
  firstName: string
  lastName: string
  role: {
    name: string
  } | null
}

export interface CommissionSaleSummary {
  id: string
  total: number
  client: {
    firstName: string
    lastName: string
  } | null
}

export interface CommissionResponse {
  id: string
  userId: string
  sellerId: string
  sellerName: string
  saleId: string
  amount: number
  percentage: number
  type: string
  date: Date
  status: string
  installerId: string | null
  installerName: string | null
  installerCommission: number | null
  installationDate: Date | null
  clientName: string | null
  description: string | null
  user: CommissionUserSummary
  seller: {
    id: string
    firstName: string
    lastName: string
    role: string | null
  }
  sale: CommissionSaleSummary
}

export interface CommissionCreateResult {
  success: true
  commission: CommissionResponse
  message: string
}

export interface ListCommissionsRepository {
  list(params: CommissionListParams): Promise<CommissionResponse[]>
}

export interface CreateCommissionRepository {
  create(input: CommissionCreateInput): Promise<CommissionResponse>
}

export interface CommissionRelationChecksRepository {
  saleExists(id: string): Promise<boolean>
  userExists(id: string): Promise<boolean>
}
