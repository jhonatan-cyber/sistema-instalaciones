export type ProductCatalogStatus = "active"

export type ProductCatalogInput = {
  code: string
  name: string
  categoryId: string
  brandId?: string | null
  salePrice: number
  originalPrice?: number
  photo?: string | null
  active?: boolean
}

export class ProductCatalogDomainError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "ProductCatalogDomainError"
  }
}