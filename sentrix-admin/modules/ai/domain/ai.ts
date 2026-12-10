import { z } from "zod"

export const classifyProductsRequestSchema = z.object({
  catalogIds: z.array(z.string()).optional(),
  forceReclassify: z.boolean().optional(),
})

export const applyClassificationsRequestSchema = z.object({
  classifications: z.array(
    z.object({
      productId: z.string(),
      categoryId: z.string(),
      categoryDescription: z.string().nullable().optional(),
      subcategoryId: z.string().nullable(),
      subcategoryName: z.string().nullable().optional(),
      subcategoryDescription: z.string().nullable().optional(),
      isNewSubcategory: z.boolean().optional(),
      brandId: z.string().nullable().optional(),
      brandName: z.string().nullable().optional(),
      isNewBrand: z.boolean().optional(),
    }),
  ).min(1),
  approvedDuplicateGroupKeys: z.array(z.string()).optional(),
})

export const enrichProductImagesRequestSchema = z.object({
  limit: z.number().int().min(1).max(25).optional(),
  minimumImages: z.number().int().min(1).max(6).optional(),
  catalogIds: z.array(z.string().uuid()).optional(),
})

export const importProductImagesRequestSchema = z.object({
  productName: z.string().min(2),
  productCatalogId: z.string().uuid().nullable().optional(),
  existingPhotos: z.array(z.string()).optional(),
  existingPrimaryPhoto: z.string().nullable().optional(),
  candidates: z.array(
    z.object({
      imageUrl: z.string().url(),
      sourcePage: z.string().url().nullable().optional(),
      sourceDomain: z.string().nullable().optional(),
      query: z.string().nullable().optional(),
      title: z.string().nullable().optional(),
      trustScore: z.number().optional(),
      qualityScore: z.number().optional(),
      relevanceScore: z.number().optional(),
      totalScore: z.number().optional(),
    }),
  ).min(1).max(8),
})

export const importBrandImagesRequestSchema = z.object({
  brandName: z.string().min(2),
  candidates: z.array(
    z.object({
      imageUrl: z.string().url(),
    }),
  ).min(1).max(4),
})

export const suggestProductImagesRequestSchema = z.object({
  name: z.string().min(2),
  brandName: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  categoryName: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
})

export const suggestBrandImagesRequestSchema = z.object({
  name: z.string().min(2),
})

export const suggestProductFeaturesRequestSchema = z.object({
  name: z.string().min(2),
  brandName: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  categoryName: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
})

export class AiDomainError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message)
    this.name = "AiDomainError"
  }
}

export function isAiDomainError(error: unknown): error is AiDomainError {
  return error instanceof AiDomainError
}
