/**
 * Storefront Product Infrastructure Mappers
 * Maps Prisma entities to DTOs
 */

import type { StorefrontProductDto } from "../../domain/storefront-product"
import type {
  StorefrontCatalogProductSource,
} from "../prisma/storefront-product-query-builders"

/* ============================================================================
 * Stock Helpers
 * ============================================================================ */

function getStorefrontCatalogStock(product: StorefrontCatalogProductSource): number {
  return product.inventories
    .filter((inventory) => inventory.status === "active")
    .reduce((total, inventory) => total + Math.max(0, inventory.stock), 0)
}

function mapBranchStocks(product: StorefrontCatalogProductSource): Array<{
  branchId: string
  branchName: string
  branchType: "branch" | "warehouse" | "unknown"
  stock: number
}> {
  return product.inventories
    .filter((inventory) => inventory.status === "active")
    .map((inventory) => ({
      branchId: inventory.branchId ?? "unknown",
      branchName: inventory.branch?.name ?? "Sin ubicación",
      branchType:
        inventory.branch?.type === "branch"
          ? "branch"
          : inventory.branch?.type === "warehouse"
            ? "warehouse"
            : "unknown",
      stock: Math.max(0, inventory.stock),
    }))
}

/* ============================================================================
 * Image Resolution
 * ============================================================================ */

export function resolveStorefrontImageUrl(
  imagePath: string | null | undefined,
  baseUrl: string,
): string | null {
  const normalizedInput = imagePath?.trim()

  if (!normalizedInput) {
    return null
  }

  try {
    const absoluteUrl = new URL(normalizedInput)

    if (
      absoluteUrl.protocol === "http:" ||
      absoluteUrl.protocol === "https:" ||
      absoluteUrl.protocol === "data:"
    ) {
      return absoluteUrl.toString()
    }
  } catch {
    // Relative paths still need to be resolved against the storefront base URL.
  }

  const normalizedPath = normalizedInput.startsWith("/")
    ? normalizedInput
    : `/${normalizedInput}`

  const publicImagePath = normalizedPath
    .replace(/^\/api\/uploads\/files\/(products|brands|ads|storefront)\//, "/img/$1/")
    .replace(/^\/api\/uploads\/files\/slides\//, "/img/slide/")
  const storefrontSafePath = publicImagePath.replace(
    /^\/img\/warranties\//,
    "/api/uploads/files/warranties/",
  )

  return new URL(storefrontSafePath, baseUrl).toString()
}

/* ============================================================================
 * Catalog Product Mapper
 * ============================================================================ */

export function mapStorefrontCatalogProduct(
  product: StorefrontCatalogProductSource,
  baseUrl: string,
): StorefrontProductDto {
  const normalizedImages = product.photos
    .map((imagePath) => resolveStorefrontImageUrl(imagePath, baseUrl))
    .filter((value: string | null): value is string => Boolean(value))
  const primaryImage =
    resolveStorefrontImageUrl(product.photo, baseUrl) ??
    normalizedImages[0] ??
    null
  const stock = getStorefrontCatalogStock(product)

  const parentCategory = product.category.parent
  const rootCategoryId = parentCategory?.id ?? product.category.id
  const subcategoryId = parentCategory ? product.category.id : null
  const categoryName = parentCategory?.name ?? product.category.name

  return {
    id: product.id,
    code: product.code ?? product.id,
    name: product.name,
    description: product.description ?? null,
    brand: product.brand?.name ?? null,
    brandId: product.brandId ?? null,
    brandLogo: resolveStorefrontImageUrl(product.brand?.logo ?? null, baseUrl),
    model: product.model ?? null,
    nextArrivalDate: product.nextArrivalDate ? product.nextArrivalDate.toISOString() : null,
    price: Number(product.salePrice),
    installerPrice: Number(product.salePrice),
    originalPrice: product.onSale && product.originalPrice ? Number(product.originalPrice) : null,
    discountPercent: product.onSale && product.discountPercent ? product.discountPercent : null,
    onSale: product.onSale ?? false,
    saleEndDate: product.saleEndDate ? product.saleEndDate.toISOString() : null,
    stock,
    branchStocks: mapBranchStocks(product),
    minimumStock: product.minimumStock,
    unit: product.unit,
    active: product.active,
    categoryId: rootCategoryId,
    subcategoryId,
    category: categoryName,
    imageUrl: primaryImage,
    photo: product.photo ?? normalizedImages[0] ?? null,
    images: normalizedImages,
    inStock: stock > 0,
    lowStock: stock > 0 && stock <= product.minimumStock,
    createdAt: product.createdAt.toISOString(),
  }
}

/* ============================================================================
 * Bulk Mappers
 * ============================================================================ */

export function mapStorefrontCatalogProducts(
  products: StorefrontCatalogProductSource[],
  baseUrl: string,
): StorefrontProductDto[] {
  return products.map((product) => mapStorefrontCatalogProduct(product, baseUrl))
}

export function deduplicateOnSaleProducts(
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
  // For on-sale products, just map directly (they come from catalog already deduplicated by ID)
  return mapStorefrontCatalogProducts(products as unknown as StorefrontCatalogProductSource[], baseUrl)
}
