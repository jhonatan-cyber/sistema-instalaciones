/**
 * DeduplicationDomain - Pure domain logic for product catalog deduplication
 * NO Prisma imports - this is business logic only
 */

import { normalizeProductPhotos } from "./CatalogSyncService"
import { getCategorySemanticKey } from "@/modules/categories/domain/services/CategoryDomainService"

export interface CatalogForDeduplication {
  id: string
  code: string
  name: string
  categoryId: string
  brandId: string | null
  brandText: string | null
  model: string | null
  description: string | null
  photo: string | null
  photos: string[]
  active: boolean
  createdAt: Date
  brand?: { name: string } | null
  sourceProducts: Array<{
    id: string
    branchId: string | null
    stock: number
    active: boolean
    categoryId: string
    parentId: string | null
  }>
  inventories: Array<{
    id: string
    branchId: string | null
    stock: number
    status: string
  }>
  _count: {
    sourceProducts: number
    saleItems: number
    purchaseItems: number
    quotationItems: number
    stockEntries: number
    withdrawals: number
    transferItems: number
    storeOrderItems: number
    inventories: number
  }
  purchasePrice: number
  salePrice: number
  minimumStock: number
  unit: string
  supplierId: string | null
}

/**
 * Normalize text for comparison
 */
export function normalizeText(value: string | null | undefined): string {
  return getCategorySemanticKey(value ?? "")
}

/**
 * Generate deduplication key for a catalog
 * Returns null if catalog doesn't have sufficient data for matching
 */
export function getCatalogDeduplicationKey(catalog: CatalogForDeduplication): string | null {
  const name = getCatalogNameKey(catalog)
  const model = getCatalogModelKey(catalog)
  const brand = getCatalogBrandKey(catalog)
  const subcategory = getCatalogSubcategoryKey(catalog)

  if (!name) return null

  // Without a model, require category + subcategory + brand to reduce false merges
  if (!model && (!brand || !subcategory)) return null

  return [
    name,
    model ? `model:${model}` : "model:",
    brand ? `brand:${brand}` : "brand:",
    `category:${catalog.categoryId}`,
    subcategory ? `subcategory:${subcategory}` : "subcategory:",
  ].join("||")
}

function getCatalogBrandKey(catalog: CatalogForDeduplication): string {
  return normalizeText(catalog.brand?.name ?? catalog.brandText ?? "")
}

function getCatalogModelKey(catalog: CatalogForDeduplication): string {
  return normalizeText(catalog.model ?? "")
}

function getCatalogNameKey(catalog: CatalogForDeduplication): string {
  const tokens = normalizeText(catalog.name)
    .split(" ")
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "es"))

  return tokens.join(" ")
}

function getCatalogSubcategoryKey(catalog: CatalogForDeduplication): string {
  const subcategoryIds = catalog.sourceProducts
    .map((product) => (product.parentId ? product.categoryId : null))
    .filter((value): value is string => typeof value === "string" && value.length > 0)

  return Array.from(new Set(subcategoryIds)).sort().join("|")
}

/**
 * Get total stock for a catalog
 */
export function getCatalogStock(catalog: CatalogForDeduplication): number {
  if (catalog.inventories.length > 0) {
    return catalog.inventories.reduce((total, inventory) => total + inventory.stock, 0)
  }

  return catalog.sourceProducts.reduce((total, product) => {
    return total + (product.active ? product.stock : 0)
  }, 0)
}

/**
 * Get all branch IDs for a catalog
 */
export function getCatalogBranches(catalog: CatalogForDeduplication): string[] {
  return Array.from(
    new Set(
      [...catalog.inventories, ...catalog.sourceProducts]
        .map((entry) => entry.branchId)
        .filter((value): value is string => typeof value === "string" && value.length > 0),
    ),
  )
}

/**
 * Calculate deduplication score for a catalog
 * Higher score = more complete data = better candidate for canonical
 */
export function getCatalogScore(catalog: CatalogForDeduplication): number {
  const relationCount =
    catalog._count.sourceProducts +
    catalog._count.saleItems +
    catalog._count.purchaseItems +
    catalog._count.quotationItems +
    catalog._count.stockEntries +
    catalog._count.withdrawals +
    catalog._count.transferItems +
    catalog._count.storeOrderItems +
    catalog._count.inventories

  const dataScore =
    (catalog.photo ? 4 : 0) +
    (catalog.photos.length > 0 ? 3 : 0) +
    (catalog.description ? 2 : 0) +
    (catalog.brandId ? 2 : 0) +
    (catalog.model ? 1 : 0)

  return relationCount * 10 + dataScore
}

/**
 * Pick canonical catalog from a group
 * Selection criteria:
 * 1. Highest score (more relations + more complete data)
 * 2. Oldest created date
 * 3. Alphabetical name
 */
export function pickCanonicalCatalog(
  catalogs: CatalogForDeduplication[],
): CatalogForDeduplication {
  return [...catalogs].sort((a, b) => {
    const scoreDiff = getCatalogScore(b) - getCatalogScore(a)
    if (scoreDiff !== 0) return scoreDiff

    const createdDiff = a.createdAt.getTime() - b.createdAt.getTime()
    if (createdDiff !== 0) return createdDiff

    return a.name.localeCompare(b.name, "es", { sensitivity: "base" })
  })[0]
}

/**
 * Merge two catalog snapshots for deduplication
 * Returns the merged data without persisting
 */
export function mergeCatalogSnapshots(
  canonical: CatalogForDeduplication,
  duplicate: CatalogForDeduplication,
): Omit<CatalogForDeduplication, "id" | "createdAt" | "brand" | "sourceProducts" | "inventories" | "_count"> {
  const canonicalImages = normalizeProductPhotos(canonical.photo, canonical.photos)
  const duplicateImages = normalizeProductPhotos(duplicate.photo, duplicate.photos)
  const photos = Array.from(
    new Set([...canonicalImages.photos, ...duplicateImages.photos]),
  )

  return {
    code: canonical.code ?? duplicate.code,
    name: canonical.name.length <= duplicate.name.length
      ? canonical.name
      : duplicate.name,
    categoryId: canonical.categoryId,
    brandId: canonical.brandId ?? duplicate.brandId,
    brandText: canonical.brandText ?? duplicate.brandText,
    model: canonical.model ?? duplicate.model,
    description: canonical.description ?? duplicate.description,
    purchasePrice: canonical.purchasePrice || duplicate.purchasePrice,
    salePrice: canonical.salePrice || duplicate.salePrice,
    minimumStock: Math.max(canonical.minimumStock, duplicate.minimumStock),
    unit: canonical.unit || duplicate.unit,
    supplierId: canonical.supplierId ?? duplicate.supplierId,
    photo: canonicalImages.photo ?? duplicateImages.photo,
    photos,
    active: canonical.active || duplicate.active,
  }
}

/**
 * Group catalogs by deduplication key
 */
export function groupCatalogsByDeduplicationKey(
  catalogs: CatalogForDeduplication[],
): Map<string, CatalogForDeduplication[]> {
  const grouped = new Map<string, CatalogForDeduplication[]>()

  for (const catalog of catalogs) {
    const key = getCatalogDeduplicationKey(catalog)
    if (!key) continue

    grouped.set(key, [...(grouped.get(key) ?? []), catalog])
  }

  return grouped
}
