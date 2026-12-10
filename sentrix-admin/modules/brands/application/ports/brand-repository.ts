import type { BrandInput } from "../../domain/brand"

export interface BrandResponse {
  id: string
  name: string
  logo: string | null
  active: boolean
  createdAt: string
  updatedAt?: string
  _count: {
    products: number
  }
}

export interface ListBrandRepository {
  list(active?: boolean, search?: string): Promise<BrandResponse[]>
}

export interface GetBrandRepository {
  getById(id: string): Promise<BrandResponse | null>
}

export interface CreateBrandRepository {
  create(input: BrandInput): Promise<BrandResponse>
}

export interface UpdateBrandRepository {
  update(id: string, input: Partial<BrandInput>): Promise<BrandResponse>
}

export interface DeleteBrandRepository {
  delete(id: string): Promise<void>
}

export interface ToggleBrandRepository {
  toggle(id: string, active: boolean): Promise<BrandResponse>
}