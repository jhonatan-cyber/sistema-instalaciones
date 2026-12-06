import type { ClientInput } from "../../domain/client"

export interface ClientResponse {
  id: string
  firstName: string
  lastName: string
  ci: string | null
  phone: string | null
  address: string | null
  totalPurchases: number
  creditLimit: number
  creditBalance: number
  active: boolean
  createdAt: string
}

export interface ListClientRepository {
  list(search?: string): Promise<ClientResponse[]>
}

export interface GetClientRepository {
  getById(id: string): Promise<ClientResponse | null>
}

export interface CreateClientRepository {
  create(input: ClientInput): Promise<ClientResponse>
}

export interface UpdateClientRepository {
  update(id: string, input: Partial<ClientInput>): Promise<ClientResponse>
}

export interface ToggleClientRepository {
  toggle(id: string, active: boolean): Promise<ClientResponse>
}

export interface DeleteClientRepository {
  delete(id: string): Promise<void>
}

export interface GetClientWithRelationsRepository {
  getByIdWithRelations(id: string): Promise<{
    id: string
    sales: unknown[]
    quotations: unknown[]
  } | null>
}