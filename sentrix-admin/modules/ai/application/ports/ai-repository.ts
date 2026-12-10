export interface AiRepository {
  classifyProducts(input: {
    catalogIds?: string[]
    forceReclassify?: boolean
  }): Promise<unknown>
  applyClassifications(input: {
    classifications: unknown[]
    approvedDuplicateGroupKeys?: string[]
  }): Promise<unknown>
  enrichProductImages(input: {
    limit?: number
    minimumImages?: number
    catalogIds?: string[]
  }): Promise<unknown>
  importProductImages(input: {
    productName: string
    productCatalogId?: string | null
    existingPhotos?: string[]
    existingPrimaryPhoto?: string | null
    candidates: unknown[]
  }): Promise<unknown>
  importBrandImages(input: {
    brandName: string
    candidates: { imageUrl: string }[]
  }): Promise<unknown>
  suggestProductImages(input: {
    name: string
    brandName?: string | null
    model?: string | null
    categoryName?: string | null
    description?: string | null
  }): Promise<unknown>
  suggestBrandImages(input: {
    name: string
  }): Promise<unknown>
  suggestProductFeatures(input: {
    name: string
    brandName?: string | null
    model?: string | null
    categoryName?: string | null
    description?: string | null
  }): Promise<{ features: string[] }>
}
