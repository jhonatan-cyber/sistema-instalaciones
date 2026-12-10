export interface ProductCatalogResponse {
  id: string
  code: string
  name: string
  salePrice: number
  originalPrice: number | null
  discountPercent: number | null
  onSale: boolean
  saleStartDate?: string | null
  saleEndDate?: string | null
  photo?: string | null
  category: { id: string; name: string }
  brand: { id: string; name: string; logo: string | null }
}

export interface ProductCatalogListParams {
  search?: string
  limit?: number
}

export interface ProductCatalogQueryRepository {
  list(params: ProductCatalogListParams): Promise<{
    data: ProductCatalogResponse[]
    count: number
  }>
}

export interface ProductCatalogCommandRepository {
  updatePromotion(params: {
    id: string
    onSale: boolean
    discountPercent?: number | null
    originalPrice?: number | null
    salePrice?: number
    saleEndDate?: Date | null
  }): Promise<{
    id: string
    name: string
    salePrice: number
    originalPrice: number | null
    discountPercent: number | null
    onSale: boolean
    saleStartDate: string | null
    saleEndDate: string | null
  }>
}
