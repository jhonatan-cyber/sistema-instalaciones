import type { CreateWithdrawalInput, UpdateWithdrawalInput } from "../../domain/withdrawal"

export interface WithdrawalResponse {
  id: string
  productId: string
  productCatalogId: string | null
  productName?: string | null
  productCode?: string | null
  productUnit?: string | null
  quantity: number
  userId: string
  userName: string
  deliveredByUserId?: string | null
  deliveredByName?: string | null
  reason: string
  notes: string | null
  branchId: string | null
  branchName: string | null
  branch?: {
    id: string
    name: string
  } | null
  status: string
  date: string
  createdAt: string
  additionalWithdrawals?: WithdrawalResponse[]
}

export interface WithdrawalListResponse {
  data: WithdrawalResponse[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface CreateWithdrawalRepository {
  create(input: CreateWithdrawalInput): Promise<WithdrawalResponse>
}

export interface UpdateWithdrawalRepository {
  update(id: string, input: UpdateWithdrawalInput): Promise<WithdrawalResponse>
  getById(id: string): Promise<{ productId: string; quantity: number } | null>
}

export interface WithdrawalQueryRepository {
  list(params: {
    page?: number
    limit?: number
  }): Promise<WithdrawalListResponse>
}
