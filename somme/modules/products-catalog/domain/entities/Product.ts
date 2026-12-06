// Framework-agnostic product entity types
export interface Product {
  id: string
  code: string
  name: string
  description: string | null
  categoryId: string
  brandId: string | null
  purchasePrice: number
  salePrice: number
  minimumStock: number
  unit: string
  supplierId: string | null
  brandName: string | null
  model: string | null
  photo: string | null
  photos: string[]
  active: boolean
  createdAt: Date
  updatedAt: Date
}

export interface ProductSnapshotInput {
  code: string
  name: string
  categoryId: string
  purchasePrice: number
  salePrice: number
  minimumStock: number
  unit: string
  supplierId?: string | null
  brandId?: string | null
  brandText?: string | null
  model?: string | null
  description?: string | null
  photo?: string | null
  photos?: string[]
  active?: boolean
}

export interface NormalizedPhotos {
  photo: string | null
  photos: string[]
}

export interface ProductCatalog {
  id: string
  code: string
  name: string
  categoryId: string
  purchasePrice: number
  salePrice: number
  minimumStock: number
  unit: string
  supplierId: string | null
  brandId: string | null
  brandText: string | null
  model: string | null
  description: string | null
  photo: string | null
  photos: string[]
  active: boolean
}

export interface BranchInventory {
  id: string
  productCatalogId: string
  branchId: string | null
  stock: number
  status: "active" | "inactive"
}