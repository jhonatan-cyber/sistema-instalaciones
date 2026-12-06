/**
 * Storefront Product Use Cases
 * Application layer use cases for storefront products
 */

import type {
  ListStorefrontProductsRepository,
  StorefrontProductResponse,
  ListStorefrontProductsResponse,
} from "../ports/storefront-product-repository"
import type {
  ListStorefrontProductsParams,
  StorefrontProductDto,
} from "../../domain/storefront-product"
import { buildStorefrontCatalogProductWhere } from "../../infrastructure/prisma/storefront-product-query-builders"
import { resolveStorefrontImageUrl, mapStorefrontCatalogProduct } from "../../infrastructure/mappers/storefront-product-mapper"
import { getStorefrontCommercialCategoryKey } from "@/modules/storefront-products/domain/services/StorefrontCategoryDomainService"
import { getStorefrontBaseUrl } from "./storefront-base-url"

/* ============================================================================
 * Application-layer ports
 * ============================================================================ */

/**
 * Port for querying subcategories.
 * Implementation lives in infrastructure.
 */
export interface SubcategoryQueryPort {
  getSubcategoryIdsForParent(parentId: string): Promise<string[]>
}

/* ============================================================================
 * Helpers (private to use-cases module)
 * ============================================================================ */

function getCatalogStock(inventories: Array<{ status: string; stock: number }>): number {
  return inventories
    .filter((inventory) => inventory.status === "active")
    .reduce((total, inventory) => total + Math.max(0, inventory.stock), 0)
}

function getCatalogProductGroupKey(product: { code: string | null; categoryId: string; name: string; brand?: { name: string } | null; model: string | null }): string {
  const normalize = (value: string | null | undefined): string => (value ?? "").trim().toLowerCase()
  const normalizedCode = normalize(product.code)

  if (normalizedCode) {
    return `code:${normalizedCode}`
  }

  return [
    "catalog",
    normalize(product.categoryId),
    normalize(product.name),
    normalize(product.brand?.name),
    normalize(product.model),
  ].join(":")
}

function pickPreferredCatalogProduct(
  current: { inventories: Array<{ status: string; stock: number }>; photo: string | null; photos: string[]; createdAt: Date },
  candidate: { inventories: Array<{ status: string; stock: number }>; photo: string | null; photos: string[]; createdAt: Date },
): typeof current {
  const currentImageCount = (current.photo ? 1 : 0) + current.photos.filter(Boolean).length
  const candidateImageCount = (candidate.photo ? 1 : 0) + candidate.photos.filter(Boolean).length

  if (candidateImageCount !== currentImageCount) {
    return candidateImageCount > currentImageCount ? candidate : current
  }

  const currentStock = getCatalogStock(current.inventories)
  const candidateStock = getCatalogStock(candidate.inventories)

  if (candidateStock !== currentStock) {
    return candidateStock > currentStock ? candidate : current
  }

  return candidate.createdAt > current.createdAt ? candidate : current
}

/* ============================================================================
 * List Storefront Products Use Case
 * ============================================================================ */

export class ListStorefrontProductsUseCase {
  constructor(
    private readonly repository: ListStorefrontProductsRepository,
    private readonly subcategoryQuery: SubcategoryQueryPort,
  ) {}

  async execute(params: ListStorefrontProductsParams = {}): Promise<ListStorefrontProductsResponse> {
    const {
      search,
      categoryId,
      subcategoryId,
      brandId,
      page = 1,
      limit = 24,
    } = params

    // Build base where clause using domain logic (only for search)
    const where = buildStorefrontCatalogProductWhere({ search })

    // Get raw products from repository
    const { products: rawProducts, total: totalRaw } = await this.repository.list({
      search,
      categoryId,
      subcategoryId,
      brandId,
      page: 1, // Get all for deduplication first
      limit: 1000, // High limit to get all for deduplication
    })

    // Deduplicate products using business logic
    const baseUrl = getStorefrontBaseUrl()
    const dedupedProducts = deduplicateStorefrontCatalogProducts(rawProducts as unknown as Parameters<typeof deduplicateStorefrontCatalogProducts>[0], baseUrl)
    const total = dedupedProducts.length

    // Apply pagination
    const skip = (page - 1) * limit
    const paginatedProducts = dedupedProducts.slice(skip, skip + limit)

    return {
      data: paginatedProducts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    }
  }
}

/**
 * Deduplicate catalog products by group key
 */
function deduplicateStorefrontCatalogProducts(
  products: Array<{
    id: string
    code: string | null
    name: string
    description: string | null
    brandId: string | null
    brand: { id: string; name: string; logo: string | null } | null
    model: string | null
    salePrice: number
    originalPrice: number | null
    onSale: boolean
    saleEndDate: Date | null
    discountPercent: number | null
    minimumStock: number
    unit: string
    active: boolean
    categoryId: string
    category: { id: string; name: string }
    photo: string | null
    photos: string[]
    inventories: Array<{ status: string; stock: number }>
    createdAt: Date
    updatedAt: Date
  }>,
  baseUrl: string,
): StorefrontProductDto[] {
  const groupedProducts = new Map<
    string,
    {
      preferred: (typeof products)[0]
      stock: number
      minimumStock: number
      photoCandidates: string[]
      imageCandidates: string[]
    }
  >()

  for (const product of products) {
    const key = getCatalogProductGroupKey(product)
    const photoCandidates = product.photo ? [product.photo] : []
    const imageCandidates = product.photos.filter(Boolean)
    const existing = groupedProducts.get(key)
    const productStock = getCatalogStock(product.inventories)

    if (!existing) {
      groupedProducts.set(key, {
        preferred: product,
        stock: productStock,
        minimumStock: product.minimumStock,
        photoCandidates,
        imageCandidates,
      })
      continue
    }

    existing.preferred = pickPreferredCatalogProduct(existing.preferred, product) as unknown as typeof existing.preferred
    existing.stock += productStock
    existing.minimumStock = Math.max(existing.minimumStock, product.minimumStock)
    existing.photoCandidates.push(...photoCandidates)
    existing.imageCandidates.push(...imageCandidates)
  }

  return Array.from(groupedProducts.values()).map((entry) => {
    const mergedPhotos = Array.from(
      new Set([...entry.photoCandidates, ...entry.imageCandidates].filter(Boolean)),
    )

    return mapStorefrontCatalogProduct(
      {
        ...entry.preferred,
        photo: mergedPhotos[0] ?? entry.preferred.photo ?? null,
        photos: mergedPhotos,
        minimumStock: entry.minimumStock,
        inventories: [
          {
            id: "__aggregated__",
            productCatalogId: entry.preferred.id,
            branchId: null,
            stock: entry.stock,
            status: "active",
            createdAt: entry.preferred.createdAt,
            updatedAt: entry.preferred.updatedAt,
          },
        ],
      } as unknown as Parameters<typeof mapStorefrontCatalogProduct>[0],
      baseUrl,
    )
  })
}
