// ProductCatalogRepository port - Interface for catalog product data access

export interface CreateCatalogProductData {
  code?: string
  name: string
  categoryId: string
  purchasePrice: number
  salePrice: number
  minimumStock: number
  unit: string
  supplierId?: string
  brandId?: string
  description?: string
  model?: string
  nextArrivalDate?: Date | string | null
  photo?: string
  photos?: string[]
}

export interface UpdateCatalogProductData {
  code?: string
  name?: string
  categoryId?: string
  purchasePrice?: number
  salePrice?: number
  minimumStock?: number
  unit?: string
  supplierId?: string
  brandId?: string
  description?: string
  model?: string
  nextArrivalDate?: Date | string | null
  photo?: string
  photos?: string[]
  active?: boolean
  onSale?: boolean
  originalPrice?: number
  discountPercent?: number
  saleStartDate?: Date
  saleEndDate?: Date
}

// Raw Prisma entity type
export interface ProductCatalogEntity {
  id: string
  code: string | null
  name: string
  categoryId: string
  purchasePrice: number
  salePrice: number
  minimumStock: number
  unit: string
  supplierId: string | null
  createdAt: Date
  updatedAt: Date
  active: boolean
  aiClassifiedAt: Date | null
  brandText: string | null
  brandId: string | null
  description: string | null
  model: string | null
  nextArrivalDate: Date | null
  photo: string | null
  photos: string[]
  onSale: boolean
  originalPrice: number | null
  discountPercent: number | null
  saleStartDate: Date | null
  saleEndDate: Date | null
}

export interface IProductCatalogRepository {
  list(): Promise<ProductCatalogEntity[]>
  getById(id: string): Promise<ProductCatalogEntity | null>
  getByCode(code: string): Promise<ProductCatalogEntity | null>
  create(data: CreateCatalogProductData): Promise<ProductCatalogEntity>
  update(id: string, data: UpdateCatalogProductData): Promise<ProductCatalogEntity>
  delete(id: string): Promise<void>
}
