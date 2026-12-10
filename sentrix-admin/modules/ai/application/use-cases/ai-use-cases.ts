import type { AiRepository } from "../ports/ai-repository"

export class ClassifyProductsUseCase {
  constructor(private readonly repository: AiRepository) {}
  async execute(input: { catalogIds?: string[]; forceReclassify?: boolean }) {
    return this.repository.classifyProducts(input)
  }
}

export class ApplyClassificationsUseCase {
  constructor(private readonly repository: AiRepository) {}
  async execute(input: { classifications: unknown[]; approvedDuplicateGroupKeys?: string[] }) {
    return this.repository.applyClassifications(input)
  }
}

export class EnrichProductImagesUseCase {
  constructor(private readonly repository: AiRepository) {}
  async execute(input: { limit?: number; minimumImages?: number; catalogIds?: string[] }) {
    return this.repository.enrichProductImages(input)
  }
}

export class ImportProductImagesUseCase {
  constructor(private readonly repository: AiRepository) {}
  async execute(input: {
    productName: string
    productCatalogId?: string | null
    existingPhotos?: string[]
    existingPrimaryPhoto?: string | null
    candidates: unknown[]
  }) {
    return this.repository.importProductImages(input)
  }
}

export class ImportBrandImagesUseCase {
  constructor(private readonly repository: AiRepository) {}
  async execute(input: { brandName: string; candidates: { imageUrl: string }[] }) {
    return this.repository.importBrandImages(input)
  }
}

export class SuggestProductImagesUseCase {
  constructor(private readonly repository: AiRepository) {}
  async execute(input: {
    name: string
    brandName?: string | null
    model?: string | null
    categoryName?: string | null
    description?: string | null
  }) {
    return this.repository.suggestProductImages(input)
  }
}

export class SuggestBrandImagesUseCase {
  constructor(private readonly repository: AiRepository) {}
  async execute(input: { name: string }) {
    return this.repository.suggestBrandImages(input)
  }
}

export class SuggestProductFeaturesUseCase {
  constructor(private readonly repository: AiRepository) {}
  async execute(input: {
    name: string
    brandName?: string | null
    model?: string | null
    categoryName?: string | null
    description?: string | null
  }) {
    return this.repository.suggestProductFeatures(input)
  }
}
