import { Prisma } from "@prisma/client"
import {
  getStorefrontCommercialCategoryName,
  getStorefrontCommercialCategoryKey,
} from "@/modules/storefront-products/domain/services/StorefrontCategoryDomainService"

export type StorefrontCategorySource = Prisma.CategoryGetPayload<{
  select: {
    id: true
    name: true
    icon: true
    description: true
    active: true
  }
}>

export type StorefrontCategoryWithProductCountSource = Prisma.CategoryGetPayload<{
  include: {
    _count: {
      select: {
        productCatalogs: true
      }
    }
  }
}>

export type StorefrontProductSource = Prisma.ProductGetPayload<{
  include: {
    category: true
  }
}>

export type StorefrontCatalogProductSource = Prisma.ProductCatalogGetPayload<{
  include: {
    category: true
    brand: true
    inventories: true
  }
}>

export interface StorefrontCategoryDto {
  id: string
  name: string
  icon: string | null
  description: string | null
  active: boolean
}

export interface StorefrontCategoryWithCountDto extends StorefrontCategoryDto {
  productCount: number
}

export interface StorefrontProductDto {
  id: string
  code: string
  name: string
  description: string | null
  brand: string | null
  brandId: string | null
  brandLogo: string | null
  model: string | null
  nextArrivalDate: string | null
  price: number
  originalPrice: number | null
  discountPercent: number | null
  onSale: boolean
  saleEndDate: string | null
  stock: number
  minimumStock: number
  unit: string
  active: boolean
  categoryId: string
  category: string | null
  imageUrl: string | null
  photo: string | null
  images: string[]
  inStock: boolean
  lowStock: boolean
  createdAt: string
}

export interface StorefrontProductWhereParams {
  search?: string | null
  categoryId?: string | null
}

export interface StorefrontCatalogProductWhereParams {
  search?: string | null
}

// Re-export commercial category functions from domain service
// Pure logic migrated to modules/storefront-products/domain/services/StorefrontCategoryDomainService.ts
export {
  getStorefrontCommercialCategoryName,
  getStorefrontCommercialCategoryKey,
} from "@/modules/storefront-products/domain/services/StorefrontCategoryDomainService"

function normalizeStorefrontProductIdentity(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase()
}

function getStorefrontProductGroupKey(product: StorefrontProductSource): string {
  const normalizedCode = normalizeStorefrontProductIdentity(product.code)

  if (normalizedCode) {
    return `code:${normalizedCode}`
  }

  return [
    "product",
    normalizeStorefrontProductIdentity(product.categoryId),
    normalizeStorefrontProductIdentity(product.name),
    normalizeStorefrontProductIdentity(product.model),
  ].join(":")
}

function getStorefrontProductImageCount(product: StorefrontProductSource): number {
  const photosCount = Array.isArray(product.photos)
    ? product.photos.filter((value: unknown): value is string => typeof value === "string" && value.length > 0).length
    : 0

  return photosCount + (product.photo ? 1 : 0)
}

function pickPreferredStorefrontProduct(
  current: StorefrontProductSource,
  candidate: StorefrontProductSource,
): StorefrontProductSource {
  const currentImageCount = getStorefrontProductImageCount(current)
  const candidateImageCount = getStorefrontProductImageCount(candidate)

  if (candidateImageCount !== currentImageCount) {
    return candidateImageCount > currentImageCount ? candidate : current
  }

  if (candidate.stock !== current.stock) {
    return candidate.stock > current.stock ? candidate : current
  }

  return candidate.createdAt > current.createdAt ? candidate : current
}

function getStorefrontCatalogProductGroupKey(
  product: StorefrontCatalogProductSource,
): string {
  const normalizedCode = normalizeStorefrontProductIdentity(product.code)

  if (normalizedCode) {
    return `code:${normalizedCode}`
  }

  return [
    "catalog",
    normalizeStorefrontProductIdentity(product.categoryId),
    normalizeStorefrontProductIdentity(product.name),
    normalizeStorefrontProductIdentity(product.brand?.name),
    normalizeStorefrontProductIdentity(product.model),
  ].join(":")
}

function getStorefrontCatalogStock(product: StorefrontCatalogProductSource): number {
  return product.inventories
    .filter((inventory) => inventory.status === "active")
    .reduce((total, inventory) => total + Math.max(0, inventory.stock), 0)
}

function getStorefrontCatalogProductImageCount(
  product: StorefrontCatalogProductSource,
): number {
  const photosCount = product.photos.filter((value) => typeof value === "string" && value.length > 0).length

  return photosCount + (product.photo ? 1 : 0)
}

function pickPreferredStorefrontCatalogProduct(
  current: StorefrontCatalogProductSource,
  candidate: StorefrontCatalogProductSource,
): StorefrontCatalogProductSource {
  const currentImageCount = getStorefrontCatalogProductImageCount(current)
  const candidateImageCount = getStorefrontCatalogProductImageCount(candidate)

  if (candidateImageCount !== currentImageCount) {
    return candidateImageCount > currentImageCount ? candidate : current
  }

  const currentStock = getStorefrontCatalogStock(current)
  const candidateStock = getStorefrontCatalogStock(candidate)

  if (candidateStock !== currentStock) {
    return candidateStock > currentStock ? candidate : current
  }

  return candidate.createdAt > current.createdAt ? candidate : current
}

export function parsePositiveInteger(
  value: string | null,
  fallback: number,
  options: {
    min?: number
    max?: number
  } = {},
): number {
  const parsed = Number.parseInt(value ?? "", 10)
  const baseValue = Number.isFinite(parsed) ? parsed : fallback
  const min = options.min ?? 1
  const max = options.max ?? Number.MAX_SAFE_INTEGER

  return Math.min(Math.max(baseValue, min), max)
}

export function buildStorefrontProductWhere({
  search,
}: StorefrontProductWhereParams = {}): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {
    active: true,
    category: {
      is: {
        active: true,
      },
    },
  }

  const normalizedSearch = search?.trim()

  if (normalizedSearch) {
    where.OR = [
      {
        name: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        code: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        model: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        category: {
          is: {
            name: {
              contains: normalizedSearch,
              mode: "insensitive",
            },
          },
        },
      },
      {
        brand: {
          is: {
            name: {
              contains: normalizedSearch,
              mode: "insensitive",
            },
          },
        },
      },
    ]
  }

  return where
}

export function buildStorefrontCatalogProductWhere({
  search,
}: StorefrontCatalogProductWhereParams = {}): Prisma.ProductCatalogWhereInput {
  const where: Prisma.ProductCatalogWhereInput = {
    active: true,
    category: {
      is: {
        active: true,
      },
    },
    inventories: {
      some: {
        status: "active",
      },
    },
  }

  const normalizedSearch = search?.trim()

  if (normalizedSearch) {
    where.OR = [
      {
        name: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        code: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        model: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: normalizedSearch,
          mode: "insensitive",
        },
      },
      {
        category: {
          is: {
            name: {
              contains: normalizedSearch,
              mode: "insensitive",
            },
          },
        },
      },
      {
        brand: {
          is: {
            name: {
              contains: normalizedSearch,
              mode: "insensitive",
            },
          },
        },
      },
    ]
  }

  return where
}

export function mapStorefrontCategory(
  category: StorefrontCategorySource,
): StorefrontCategoryDto {
  return {
    id: getStorefrontCommercialCategoryKey(category.name),
    name: getStorefrontCommercialCategoryName(category.name),
    icon: category.icon ?? null,
    description: category.description ?? null,
    active: category.active,
  }
}

export function mapStorefrontCategoryWithCount(
  category: StorefrontCategoryWithProductCountSource,
): StorefrontCategoryWithCountDto {
  return {
    ...mapStorefrontCategory(category),
    productCount: category._count.productCatalogs,
  }
}

export function groupStorefrontCategoriesWithCount(
  categories: StorefrontCategoryWithProductCountSource[],
): StorefrontCategoryWithCountDto[] {
  const groupedCategories = new Map<string, StorefrontCategoryWithCountDto>()

  for (const category of categories) {
    const commercialName = getStorefrontCommercialCategoryName(category.name)
    const groupKey = getStorefrontCommercialCategoryKey(category.name)
    const currentCategory = groupedCategories.get(groupKey)

    if (currentCategory) {
      currentCategory.productCount += category._count.productCatalogs
      if (!currentCategory.icon && category.icon) {
        currentCategory.icon = category.icon
      }
      if (!currentCategory.description && category.description) {
        currentCategory.description = category.description
      }
      continue
    }

    groupedCategories.set(groupKey, {
      id: groupKey,
      name: commercialName,
      icon: category.icon ?? null,
      description: category.description ?? null,
      active: category.active,
      productCount: category._count.productCatalogs,
    })
  }

  return Array.from(groupedCategories.values()).sort((left, right) =>
    left.name.localeCompare(right.name, "es"),
  )
}

export function resolveStorefrontImageUrl(
  imagePath: string | null | undefined,
  baseUrl: string,
): string | null {
  if (!imagePath) {
    return null
  }

  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://") ||
    imagePath.startsWith("data:")
  ) {
    return imagePath
  }

  const trimmedPath = imagePath.trim()
  let normalizedPath = trimmedPath

  if (!normalizedPath.startsWith("/")) {
    normalizedPath = `/${normalizedPath}`
  }

  if (normalizedPath.startsWith("/img/")) {
    return new URL(normalizedPath, baseUrl).toString()
  }

  if (normalizedPath.startsWith("/products/")) {
    normalizedPath = `/img${normalizedPath}`
    return new URL(normalizedPath, baseUrl).toString()
  }

  if (!normalizedPath.includes("/")) {
    normalizedPath = `/img/products/${normalizedPath}`
  }

  return new URL(normalizedPath, baseUrl).toString()
}

export function mapStorefrontProduct(
  product: StorefrontProductSource,
  baseUrl: string,
): StorefrontProductDto {
  const productPhotos = Array.isArray(product.photos)
    ? product.photos.filter((value: unknown): value is string => typeof value === "string" && value.length > 0)
    : []
  const normalizedImages = productPhotos
    .map((imagePath: string) => resolveStorefrontImageUrl(imagePath, baseUrl))
    .filter((value: string | null): value is string => Boolean(value))
  const primaryImage = resolveStorefrontImageUrl(product.photo, baseUrl) ?? normalizedImages[0] ?? null
  return {
    id: product.id,
    code: product.code,
    name: product.name,
    description: product.description ?? null,
    brand: null,
    brandId: null,
    brandLogo: null,
    model: product.model ?? null,
    nextArrivalDate: null,
    price: Number(product.salePrice),
    originalPrice: null,
    discountPercent: null,
    onSale: false,
    saleEndDate: null,
    stock: product.stock,
    minimumStock: product.minimumStock,
    unit: product.unit,
    active: product.active,
    categoryId: product.category
      ? getStorefrontCommercialCategoryKey(product.category.name)
      : product.categoryId,
    category: product.category ? mapStorefrontCategory(product.category)?.name ?? null : null,
    imageUrl: primaryImage,
    photo: product.photo ?? normalizedImages[0] ?? null,
    images: normalizedImages,
    inStock: product.stock > 0,
    lowStock: product.stock > 0 && product.stock <= product.minimumStock,
    createdAt: product.createdAt.toISOString(),
  }
}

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
    originalPrice: product.onSale && product.originalPrice ? Number(product.originalPrice) : null,
    discountPercent: product.onSale && product.discountPercent ? product.discountPercent : null,
    onSale: product.onSale ?? false,
    saleEndDate: product.saleEndDate ? product.saleEndDate.toISOString() : null,
    stock,
    minimumStock: product.minimumStock,
    unit: product.unit,
    active: product.active,
    categoryId: getStorefrontCommercialCategoryKey(product.category.name),
    category: product.category.name,
    imageUrl: primaryImage,
    photo: product.photo ?? normalizedImages[0] ?? null,
    images: normalizedImages,
    inStock: stock > 0,
    lowStock: stock > 0 && stock <= product.minimumStock,
    createdAt: product.createdAt.toISOString(),
  }
}

export function mapStorefrontProducts(
  products: StorefrontProductSource[],
  baseUrl: string,
): StorefrontProductDto[] {
  const groupedProducts = new Map<
    string,
    {
      preferred: StorefrontProductSource
      stock: number
      minimumStock: number
      photoCandidates: string[]
      imageCandidates: string[]
    }
  >()

  for (const product of products) {
    const key = getStorefrontProductGroupKey(product)
    const photoCandidates = product.photo ? [product.photo] : []
    const imageCandidates = Array.isArray(product.photos)
      ? product.photos.filter((value: unknown): value is string => typeof value === "string" && value.length > 0)
      : []
    const existing = groupedProducts.get(key)

    if (!existing) {
      groupedProducts.set(key, {
        preferred: product,
        stock: product.stock,
        minimumStock: product.minimumStock,
        photoCandidates,
        imageCandidates,
      })
      continue
    }

    existing.preferred = pickPreferredStorefrontProduct(existing.preferred, product)
    existing.stock += product.stock
    existing.minimumStock = Math.max(existing.minimumStock, product.minimumStock)
    existing.photoCandidates.push(...photoCandidates)
    existing.imageCandidates.push(...imageCandidates)
  }

  return Array.from(groupedProducts.values()).map((entry) => {
    const mergedPhotos = Array.from(
      new Set([...entry.photoCandidates, ...entry.imageCandidates].filter(Boolean)),
    )

    const primaryPhoto = mergedPhotos[0] ?? entry.preferred.photo ?? null

    return mapStorefrontProduct(
      {
        ...entry.preferred,
        stock: entry.stock,
        minimumStock: entry.minimumStock,
        photo: primaryPhoto,
        photos: mergedPhotos,
      } as StorefrontProductSource,
      baseUrl,
    )
  })
}

export function mapStorefrontCatalogProducts(
  products: StorefrontCatalogProductSource[],
  baseUrl: string,
): StorefrontProductDto[] {
  const groupedProducts = new Map<
    string,
    {
      preferred: StorefrontCatalogProductSource
      stock: number
      minimumStock: number
      photoCandidates: string[]
      imageCandidates: string[]
    }
  >()

  for (const product of products) {
    const key = getStorefrontCatalogProductGroupKey(product)
    const photoCandidates = product.photo ? [product.photo] : []
    const imageCandidates = product.photos.filter(Boolean)
    const existing = groupedProducts.get(key)
    const productStock = getStorefrontCatalogStock(product)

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

    existing.preferred = pickPreferredStorefrontCatalogProduct(existing.preferred, product)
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
      } as StorefrontCatalogProductSource,
      baseUrl,
    )
  })
}
