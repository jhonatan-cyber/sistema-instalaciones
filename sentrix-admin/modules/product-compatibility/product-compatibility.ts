import { prisma } from "@/lib/prisma"
import {
  createCanonicalCompatibilityPairs,
  normalizeCompatibleProductIds,
} from "./domain"

export { ProductCompatibilityInputError } from "./domain"

export class ProductCatalogItemNotFoundError extends Error {
  constructor() {
    super("No se encontró el producto del catálogo.")
    this.name = "ProductCatalogItemNotFoundError"
  }
}

export class CompatibleProductUnavailableError extends Error {
  constructor() {
    super("Uno o más productos seleccionados ya no están activos en el catálogo.")
    this.name = "CompatibleProductUnavailableError"
  }
}

const compatibilityProductSelect = {
  id: true,
  code: true,
  name: true,
  model: true,
  photo: true,
  photos: true,
  active: true,
  category: {
    select: {
      id: true,
      name: true,
      active: true,
    },
  },
  brand: {
    select: {
      id: true,
      name: true,
    },
  },
} as const

type CompatibilityProduct = {
  id: string
  code: string | null
  name: string
  model: string | null
  photo: string | null
  photos: string[]
  active: boolean
  category: { id: string; name: string; active: boolean }
  brand: { id: string; name: string } | null
}

function getRelatedProduct(
  row: { product: CompatibilityProduct; compatibleProduct: CompatibilityProduct },
  productId: string,
) {
  return row.product.id === productId ? row.compatibleProduct : row.product
}

async function findCompatibilityProducts(productId: string): Promise<CompatibilityProduct[]> {
  const rows = await prisma.productCatalogCompatibility.findMany({
    where: {
      OR: [{ productId }, { compatibleProductId: productId }],
    },
    select: {
      product: { select: compatibilityProductSelect },
      compatibleProduct: { select: compatibilityProductSelect },
    },
  })

  const seen = new Set<string>()
  return rows
    .map((row) => getRelatedProduct(row, productId))
    .filter((product) => {
      if (seen.has(product.id)) return false
      seen.add(product.id)
      return true
    })
    .sort((left, right) => left.name.localeCompare(right.name))
}

export async function getProductCompatibility(productId: string) {
  const product = await prisma.productCatalog.findUnique({
    where: { id: productId },
    select: { id: true },
  })
  if (!product) return null

  return { data: await findCompatibilityProducts(productId) }
}

export async function replaceProductCompatibility(productId: string, value: unknown) {
  const compatibleProductIds = normalizeCompatibleProductIds(productId, value)

  await prisma.$transaction(async (transaction) => {
    const product = await transaction.productCatalog.findUnique({
      where: { id: productId },
      select: { id: true },
    })
    if (!product) throw new ProductCatalogItemNotFoundError()

    if (compatibleProductIds.length > 0) {
      const activeProducts = await transaction.productCatalog.findMany({
        where: {
          id: { in: compatibleProductIds },
          active: true,
        },
        select: { id: true },
      })
      if (activeProducts.length !== compatibleProductIds.length) {
        throw new CompatibleProductUnavailableError()
      }
    }

    await transaction.productCatalogCompatibility.deleteMany({
      where: {
        OR: [{ productId }, { compatibleProductId: productId }],
      },
    })

    const pairs = createCanonicalCompatibilityPairs(productId, compatibleProductIds)
    if (pairs.length > 0) {
      await transaction.productCatalogCompatibility.createMany({ data: pairs })
    }
  })

  return getProductCompatibility(productId)
}

export async function listPublicCompatibleProducts(productId: string) {
  const products = await findCompatibilityProducts(productId)
  return products
    .filter((product) => product.active && product.category.active)
    .map(({ id, code, name, model, photo, photos, category, brand }) => ({
      id,
      code,
      name,
      model,
      photo,
      photos,
      category: { id: category.id, name: category.name },
      brand,
    }))
}