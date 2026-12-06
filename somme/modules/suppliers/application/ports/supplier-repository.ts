// Repository interfaces for Supplier module

import type { SupplierInput } from "../../domain/supplier"

export interface SupplierResponse {
  id: string
  name: string
  company: string | null
  phone: string
  email: string | null
  address: string | null
  totalPurchases: number
  active: boolean
  createdAt: string
  updatedAt?: string
}

export interface ListSupplierRepository {
  list(params: { search?: string }): Promise<SupplierResponse[]>
}

export interface GetSupplierRepository {
  getById(id: string): Promise<SupplierResponse | null>
}

export interface CreateSupplierRepository {
  create(input: SupplierInput): Promise<SupplierResponse>
}

export interface UpdateSupplierRepository {
  update(id: string, input: Partial<SupplierInput>): Promise<SupplierResponse>
}

export interface ToggleSupplierRepository {
  toggleActive(id: string, active: boolean): Promise<SupplierResponse>
}

export interface DeleteSupplierRepository {
  delete(id: string): Promise<void>
  checkDependencies(id: string): Promise<{ hasProducts: boolean; hasPurchases: boolean }>
}