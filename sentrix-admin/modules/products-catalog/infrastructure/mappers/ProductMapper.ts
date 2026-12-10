// ProductMapper - Maps Prisma entities to DTOs
import type { ProductEntity } from "../../application/ports/ProductRepository"
import type { ProductDTO } from "../../application/dto/ProductDTO"
import type { ProductCatalogEntity } from "../../application/ports/ProductCatalogRepository"
import type { ProductCatalogDTO } from "../../application/dto/ProductDTO"
import type { InventoryEntity } from "../../application/ports/InventoryRepository"
import type { InventoryDTO } from "../../application/dto/ProductDTO"

/**
 * Serializes a Date to an ISO string but ensures the date portion reflects
 * the Bolivia calendar day (UTC-4), not the UTC day.
 *
 * For date-only fields (nextArrivalDate, saleStartDate, saleEndDate) that are
 * stored as DateTime in Postgres (always UTC), the plain .toISOString() can
 * return "2026-08-04T00:00:00.000Z" which a client running on UTC-4 would
 * read as "2026-08-03T20:00:00" — showing the previous day in a date picker.
 *
 * By keeping the full ISO string but ensuring the stored time is noon Bolivia
 * (16:00 UTC) any .slice(0,10) extraction will yield the correct local date.
 * If the value was already stored correctly we just forward the ISO string as-is.
 */
function toBoliviaDateIso(value: Date | string | null | undefined): string | null {
  if (!value) return null
  const d = value instanceof Date ? value : new Date(value)
  if (isNaN(d.getTime())) return null
  // Extract the calendar date in Bolivia (UTC-4) and return a noon-Bolivia ISO.
  const boliviaDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/La_Paz",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d)
  // Return as a Bolivia-noon timestamp so that any slice(0,10) yields the right day.
  return new Date(`${boliviaDate}T12:00:00-04:00`).toISOString()
}

/**
 * Admin product query type (migrated from admin-compat.ts)
 */
export type AdminProductQuery = {
  search?: string
  categoryId?: string | null
  subcategoryId?: string | null
  supplierId?: string | null
  brandId?: string | null
  branchId?: string | null
  lowStock?: boolean
  activeOnly?: boolean
}

/**
 * Maps a Product Prisma entity to ProductDTO
 * Handles both new brand relations and legacy string brand
 */
export function mapProductToDTO(entity: ProductEntity): ProductDTO {
  // brand puede ser el objeto relación { id, name, ... } o un string legacy
  const brandObj = entity.brand && typeof entity.brand === "object" ? entity.brand as Record<string, unknown> : null
  const brandName = (brandObj?.name as string | null) ?? (typeof entity.brand === "string" ? entity.brand : null) ?? entity.brandText ?? null
  const parentCategory = entity.parent && typeof entity.parent === "object" ? entity.parent as Record<string, unknown> : null
  const leafCategory = entity.category && typeof entity.category === "object" ? entity.category as Record<string, unknown> : null

  return {
    id: entity.id,
    code: entity.code,
    name: entity.name,
    categoryId: entity.parentId ?? entity.categoryId,
    category: (parentCategory?.name as string | null) ?? (leafCategory?.name as string | null) ?? null,
    subcategoryId: entity.parentId ? entity.categoryId : null,
    subcategory: entity.parentId ? ((leafCategory?.name as string | null) ?? null) : null,
    purchasePrice: entity.purchasePrice,
    salePrice: entity.salePrice,
    stock: entity.stock,
    minimumStock: entity.minimumStock,
    unit: entity.unit,
    supplierId: entity.supplierId,
    supplier: entity.supplier ?? null,
    branchId: entity.branchId,
    branchName: entity.branch ? (entity.branch as Record<string, unknown>).name as string | null ?? null : null,
    brandId: entity.brandId,
    brand: brandName,
    model: entity.model ?? null,
    nextArrivalDate: toBoliviaDateIso(entity.nextArrivalDate),
    description: entity.description ?? null,
    photo: entity.photo ?? null,
    photos: Array.isArray(entity.photos) ? entity.photos : [],
    active: entity.active,
    createdAt: entity.createdAt instanceof Date ? entity.createdAt.toISOString() : String(entity.createdAt),
    catalogProductId: entity.catalogProductId ?? null,
  }
}

/**
 * Maps a ProductCatalog Prisma entity to ProductCatalogDTO
 */
export function mapProductCatalogToDTO(entity: ProductCatalogEntity): ProductCatalogDTO {
  return {
    id: entity.id,
    code: entity.code,
    name: entity.name,
    categoryId: entity.categoryId,
    purchasePrice: entity.purchasePrice,
    salePrice: entity.salePrice,
    minimumStock: entity.minimumStock,
    unit: entity.unit,
    supplierId: entity.supplierId,
    active: entity.active,
    createdAt: entity.createdAt instanceof Date ? entity.createdAt.toISOString() : String(entity.createdAt),
    updatedAt: entity.updatedAt instanceof Date ? entity.updatedAt.toISOString() : String(entity.updatedAt),
    brandId: entity.brandId,
    brand: entity.brandText ?? null,
    description: entity.description ?? null,
    model: entity.model ?? null,
    nextArrivalDate: toBoliviaDateIso(entity.nextArrivalDate),
    photo: entity.photo ?? null,
    photos: Array.isArray(entity.photos) ? entity.photos : [],
    onSale: entity.onSale,
    originalPrice: entity.originalPrice,
    discountPercent: entity.discountPercent,
    saleStartDate: toBoliviaDateIso(entity.saleStartDate),
    saleEndDate: toBoliviaDateIso(entity.saleEndDate),
  }
}

/**
 * Maps an Inventory Prisma entity to InventoryDTO
 */
export function mapInventoryToDTO(entity: InventoryEntity, branchName?: string | null): InventoryDTO {
  return {
    id: entity.id,
    productCatalogId: entity.productCatalogId,
    branchId: entity.branchId,
    stock: entity.stock,
    status: entity.status,
    createdAt: entity.createdAt instanceof Date ? entity.createdAt.toISOString() : String(entity.createdAt),
    updatedAt: entity.updatedAt instanceof Date ? entity.updatedAt.toISOString() : String(entity.updatedAt),
    branchName: branchName ?? null,
  }
}

/**
 * Builds the where clause for product queries (migrated from admin-compat.ts)
 */
export function buildAdminProductWhere(filter: {
  search?: string
  categoryId?: string | null
  subcategoryId?: string | null
  supplierId?: string | null
  brandId?: string | null
  branchId?: string | null
  lowStock?: boolean
  activeOnly?: boolean
  customerPriceMultiplier?: number
}): Record<string, unknown> {
  const clauses: Record<string, unknown>[] = []

  if (filter.activeOnly) {
    clauses.push({ active: true })
  }

  if (filter.search) {
    for (const searchTerm of filter.search.trim().split(/\s+/).filter(Boolean)) {
      const contains = { contains: searchTerm, mode: "insensitive" }
      const matches: Record<string, unknown>[] = [
        { name: contains },
        { code: contains },
        { sn: contains },
        { brandText: contains },
        { brand: { is: { name: contains } } },
        { model: contains },
        { description: contains },
        { unit: contains },
        { supplier: { is: { name: contains } } },
        { category: { is: { name: contains } } },
        { parent: { is: { name: contains } } },
        { branch: { is: { name: contains } } },
        { createdByUser: { is: { OR: [{ firstName: contains }, { lastName: contains }] } } },
      ]
      const numericTerm = Number(searchTerm.replace(",", "."))
      if (searchTerm.trim() && Number.isFinite(numericTerm)) {
        matches.push({ salePrice: numericTerm }, { stock: numericTerm }, { minimumStock: numericTerm })
        const customerPriceMultiplier = filter.customerPriceMultiplier
        if (customerPriceMultiplier && Number.isFinite(customerPriceMultiplier) && customerPriceMultiplier > 0) {
          const installerPrice = Math.round((numericTerm / customerPriceMultiplier + Number.EPSILON) * 100) / 100
          matches.push({ salePrice: installerPrice })
        }
      }
      clauses.push({ OR: matches })
    }
  }

  if (filter.subcategoryId && filter.subcategoryId !== "all") {
    clauses.push({ categoryId: filter.subcategoryId })
  } else if (filter.categoryId && filter.categoryId !== "all") {
    clauses.push({
      OR: [
        { categoryId: filter.categoryId, parentId: null },
        { parentId: filter.categoryId },
      ],
    })
  }

  if (filter.supplierId && filter.supplierId !== "all") {
    clauses.push({ supplierId: filter.supplierId })
  }

  if (filter.brandId && filter.brandId !== "all") {
    clauses.push({ brandId: filter.brandId })
  }

  if (filter.branchId && filter.branchId !== "all") {
    clauses.push({ branchId: filter.branchId })
  }

  // Note: lowStock filter needs to be applied after fetching
  // because Prisma doesn't support comparing two columns directly in the same model

  if (clauses.length === 0) return {}
  if (clauses.length === 1) return clauses[0]
  return { AND: clauses }
}

/**
 * Filters products by low stock after fetching
 */
export function filterLowStock<T extends { stock: number; minimumStock: number }>(products: T[]): T[] {
  return products.filter((p) => p.stock <= p.minimumStock)
}

// ============================================================================
// Grouping and serialization for export - migrated from lib-compat
// ============================================================================

function getAdminProductGroupKey(product: {
  catalogProductId?: string | null
  code?: string
  id?: string
  name?: string
  categoryId?: string | null
  brandId?: string | null
  model?: string | null
}) {
  if (product.catalogProductId) {
    return `catalog:${product.catalogProductId}`
  }

  const code = typeof product.code === "string" ? product.code.trim().toUpperCase() : ""
  const name = typeof product.name === "string" ? product.name.trim().toUpperCase() : ""
  const categoryId =
    typeof product.categoryId === "string" && product.categoryId.trim().length > 0
      ? product.categoryId.trim()
      : "no-category"
  const brandId =
    typeof product.brandId === "string" && product.brandId.trim().length > 0
      ? product.brandId.trim()
      : "no-brand"
  const model =
    typeof product.model === "string" && product.model.trim().length > 0
      ? product.model.trim().toUpperCase()
      : "no-model"

  if (code) {
    return `code:${code}|name:${name}|category:${categoryId}|brand:${brandId}|model:${model}`
  }

  return `legacy:${product.id}`
}

function compareAdminProducts(a: { branch?: { name?: string | null } | null; createdAt: Date | string }, b: { branch?: { name?: string | null } | null; createdAt: Date | string }) {
  const branchA = (a.branch?.name ?? "").toLowerCase()
  const branchB = (b.branch?.name ?? "").toLowerCase()

  if (branchA && branchB && branchA !== branchB) {
    return branchA.localeCompare(branchB, "es")
  }

  const dateA = new Date(a.createdAt).getTime()
  const dateB = new Date(b.createdAt).getTime()
  return dateA - dateB
}

/**
 * Serialize a single admin product (migrated from admin-compat.ts)
 */
export function serializeAdminProduct(product: Record<string, unknown>) {
  const brandObj = product.brand && typeof product.brand === "object" ? product.brand as Record<string, unknown> : null
  const brandName = (brandObj?.name as string | null) ?? (typeof product.brand === "string" ? product.brand as string : null) ?? (product.brandText as string | null) ?? null
  const parentCategory = product.parent && typeof product.parent === "object" ? product.parent as Record<string, unknown> : null
  const leafCategory = product.category && typeof product.category === "object" ? product.category as Record<string, unknown> : null
  const creator = product.createdByUser && typeof product.createdByUser === "object"
    ? product.createdByUser as Record<string, unknown>
    : null
  const creatorName = creator
    ? `${String(creator.firstName ?? "").trim()} ${String(creator.lastName ?? "").trim()}`.trim() || null
    : null

  return {
    id: product.id,
    code: product.code,
    name: product.name,
    sn: product.sn ?? null,
    category: parentCategory ?? leafCategory ?? null,
    categoryId: (product.parentId as string | null) ?? product.categoryId,
    parentId: (product.parentId as string | null) ?? null,
    subcategoryId: parentCategory ? product.categoryId : null,
    subcategory: parentCategory ? leafCategory : null,
    purchasePrice: product.purchasePrice,
    salePrice: product.salePrice,
    stock: product.stock,
    minimumStock: product.minimumStock,
    unit: product.unit,
    supplierId: product.supplierId ?? null,
    supplier: product.supplier,
    branchId: product.branchId ?? null,
    branchName: product.branch ? (product.branch as Record<string, unknown>).name : null,
    branchType: product.branch ? (product.branch as Record<string, unknown>).type ?? null : null,
    brandId: product.brandId ?? null,
    brand: brandName,
    model: product.model ?? null,
    nextArrivalDate: product.nextArrivalDate
      ? toBoliviaDateIso(product.nextArrivalDate instanceof Date ? product.nextArrivalDate : String(product.nextArrivalDate))
      : null,
    description: product.description ?? null,
    photo: product.photo ?? null,
    photos: Array.isArray(product.photos) ? product.photos : [],
    active: product.active,
    createdAt: product.createdAt instanceof Date ? product.createdAt.toISOString() : product.createdAt,
    catalogProductId: product.catalogProductId ?? null,
    createdByUserId: (product.createdByUserId as string | null) ?? null,
    createdByName: creatorName,
  }
}

/**
 * Serialize grouped admin products for export
 */
export function serializeGroupedAdminProducts(products: Record<string, unknown>[]) {
  const grouped = new Map<string, Record<string, unknown>[]>()

  for (const product of products) {
    const key = getAdminProductGroupKey(product as { catalogProductId?: string | null; code?: string; id?: string })
    const existing = grouped.get(key)

    if (existing) {
      existing.push(product)
    } else {
      grouped.set(key, [product])
    }
  }

  return Array.from(grouped.values())
    .map((group) => {
      const sortedGroup = [...group].sort((a, b) => compareAdminProducts(a as { branch?: { name?: string | null } | null; createdAt: Date | string }, b as { branch?: { name?: string | null } | null; createdAt: Date | string }))

      // Dedupe rows by branch inside a group. If duplicates exist in the same
      // branch, keep the newest one to avoid inflating stock totals.
      const byBranch = new Map<string, Record<string, unknown>>()
      for (const product of sortedGroup) {
        const branchId =
          typeof product.branchId === "string" && product.branchId.trim().length > 0
            ? product.branchId.trim()
            : `no-branch:${String(product.id ?? "")}`
        const existing = byBranch.get(branchId)
        if (!existing) {
          byBranch.set(branchId, product)
          continue
        }

        const existingDate = new Date(String(existing.createdAt ?? "")).getTime()
        const candidateDate = new Date(String(product.createdAt ?? "")).getTime()
        if (!Number.isNaN(candidateDate) && (Number.isNaN(existingDate) || candidateDate >= existingDate)) {
          byBranch.set(branchId, product)
        }
      }

      const uniqueBranchRows = Array.from(byBranch.values()).sort((a, b) =>
        compareAdminProducts(
          a as { branch?: { name?: string | null } | null; createdAt: Date | string },
          b as { branch?: { name?: string | null } | null; createdAt: Date | string },
        ),
      )

      const primaryProduct = uniqueBranchRows[0]
      const branchProducts = uniqueBranchRows.map((product) => serializeAdminProduct(product))
      const totalStock = uniqueBranchRows.reduce(
        (sum, product) => sum + (Number(product.stock) || 0),
        0,
      )
      const activeBranchCount = uniqueBranchRows.filter((product) => product.active).length
      const lowStockBranchCount = uniqueBranchRows.filter(
        (product) => Number(product.stock) <= Number(product.minimumStock),
      ).length

      return {
        ...serializeAdminProduct(primaryProduct),
        grouped: true,
        totalStock,
        branchCount: uniqueBranchRows.length,
        activeBranchCount,
        lowStockBranchCount,
        branchProducts,
      }
    })
    .sort((a, b) => (a.name as string).localeCompare(b.name as string, "es"))
}

// ============================================================================
// Inventory metrics - migrated from lib/products/inventory-metrics.ts
// ============================================================================

type InventoryEntry = {
  id: string
  stock: number
  status: string
  branchId: string | null
  branch: {
    id: string
    name: string
  } | null
  productCatalog: {
    id: string
    code: string | null
    name: string
    categoryId: string
    purchasePrice: number
    salePrice: number
    minimumStock: number
    unit: string
    active: boolean
    category: {
      id: string
      name: string
    }
  }
}

/**
 * Groups inventory entries by catalog product
 */
export function groupInventoryEntriesByCatalog(entries: InventoryEntry[]) {
  const grouped = new Map<
    string,
    {
      productCatalogId: string
      code: string | null
      name: string
      categoryId: string
      categoryName: string
      purchasePrice: number
      salePrice: number
      minimumStock: number
      unit: string
      stock: number
      branches: string[]
    }
  >()

  for (const entry of entries) {
    const key = entry.productCatalog.id
    const current = grouped.get(key)

    if (current) {
      current.stock += entry.stock
      if (entry.branch?.name) {
        current.branches.push(entry.branch.name)
      }
      continue
    }

    grouped.set(key, {
      productCatalogId: entry.productCatalog.id,
      code: entry.productCatalog.code ?? null,
      name: entry.productCatalog.name,
      categoryId: entry.productCatalog.categoryId,
      categoryName: entry.productCatalog.category.name,
      purchasePrice: entry.productCatalog.purchasePrice,
      salePrice: entry.productCatalog.salePrice,
      minimumStock: entry.productCatalog.minimumStock,
      unit: entry.productCatalog.unit,
      stock: entry.stock,
      branches: entry.branch?.name ? [entry.branch.name] : [],
    })
  }

  return Array.from(grouped.values())
}

/**
 * Get summary statistics by catalog product
 */
export function getInventorySummaryByCatalog(entries: InventoryEntry[]) {
  const products = groupInventoryEntriesByCatalog(entries)
  const totalInvestment = products.reduce((sum, product) => {
    return sum + product.stock * product.purchasePrice
  }, 0)
  const lowStockProducts = products.filter((product) => {
    return product.minimumStock > 0 && product.stock <= product.minimumStock
  })
  const outOfStockProducts = products.filter((product) => product.stock === 0)

  return {
    products,
    totalProducts: products.length,
    totalInvestment,
    lowStockProducts,
    lowStockCount: lowStockProducts.length,
    outOfStockProducts,
    outOfStockCount: outOfStockProducts.length,
  }
}

/**
 * Deduplicate admin products for export (migrated from admin-compat.ts)
 */
export function dedupeAdminProductsForExport<T extends {
  code: string
  brand?: string | null
  model?: string | null
}>(products: T[]) {
  const uniqueMap = new Map<string, T>()

  for (const product of products) {
    const brand = (product.brand ?? "").trim().toUpperCase()
    const model = (product.model ?? "").trim().toUpperCase()
    const key = brand || model ? `${brand}|${model}` : product.code.trim().toUpperCase()

    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, product)
    }
  }

  return Array.from(uniqueMap.values())
}
