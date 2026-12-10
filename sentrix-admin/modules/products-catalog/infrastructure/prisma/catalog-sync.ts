/**
 * Catalog Sync - Infrastructure layer
 * Migrated from lib/products/catalog-sync.ts
 * Standalone functions that use Prisma directly
 */

import { Prisma } from "@prisma/client"
import { normalizeProductPhotos } from "@/modules/products-catalog/domain/services/CatalogSyncService"

type ProductTx = Omit<
  Prisma.TransactionClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>

type ProductSnapshotInput = {
  code: string
  name: string
  categoryId: string
  purchasePrice: number
  salePrice: number
  minimumStock: number
  unit: string
  supplierId?: string | null
  brandId?: string | null
  brandText?: string | null
  model?: string | null
  nextArrivalDate?: Date | string | null
  description?: string | null
  photo?: string | null
  photos?: string[]
  active?: boolean
}

export async function upsertCatalogFromProduct(
  tx: ProductTx,
  input: ProductSnapshotInput,
  existingCatalogId?: string | null,
) {
  const normalizedImages = normalizeProductPhotos(input.photo, input.photos)
  const catalogData = {
    code: input.code,
    name: input.name,
    categoryId: input.categoryId,
    purchasePrice: input.purchasePrice,
    salePrice: input.salePrice,
    minimumStock: input.minimumStock,
    unit: input.unit,
    supplierId: input.supplierId ?? null,
    brandId: input.brandId ?? null,
    brandText: input.brandText ?? null,
    model: input.model ?? null,
    nextArrivalDate: input.nextArrivalDate ? new Date(input.nextArrivalDate) : null,
    description: input.description ?? null,
    photo: normalizedImages.photo,
    photos: normalizedImages.photos,
    active: input.active ?? true,
  }

  const existingCatalog =
    (existingCatalogId
      ? await tx.productCatalog.findUnique({
          where: { id: existingCatalogId },
        })
      : null) ??
    (await tx.productCatalog.findFirst({
      where: {
        code: input.code,
      },
    }))

  if (existingCatalog) {
    return tx.productCatalog.update({
      where: {
        id: existingCatalog.id,
      },
      data: catalogData,
    })
  }

  return tx.productCatalog.create({
    data: catalogData,
  })
}

export async function syncCatalogBranchInventory(
  tx: ProductTx,
  catalogProductId: string,
  branchId: string | null | undefined,
) {
  const branchWhere = branchId ? { branchId } : { branchId: null }

  const [sourceProducts, existingInventory] = await Promise.all([
    tx.product.findMany({
      where: {
        catalogProductId,
        ...branchWhere,
      },
      select: {
        id: true,
        stock: true,
        active: true,
      },
    }),
    tx.productBranchInventory.findFirst({
      where: {
        productCatalogId: catalogProductId,
        ...branchWhere,
      },
    }),
  ])

  const stock = sourceProducts.reduce((total: number, product: { active: boolean; stock: number }) => {
    return total + (product.active ? product.stock : 0)
  }, 0)
  const hasActiveProducts = sourceProducts.some((product: { active: boolean }) => product.active)
  const status = hasActiveProducts ? "active" : "inactive"

  if (existingInventory) {
    return tx.productBranchInventory.update({
      where: {
        id: existingInventory.id,
      },
      data: {
        stock,
        status,
      },
    })
  }

  return tx.productBranchInventory.create({
    data: {
      productCatalogId: catalogProductId,
      branchId: branchId ?? null,
      stock,
      status,
    },
  })
}

export async function syncCatalogStateFromLegacy(
  tx: ProductTx,
  catalogProductId: string,
) {
  const activeProducts = await tx.product.findMany({
    where: {
      catalogProductId,
      active: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 1,
  })

  const reference = activeProducts[0]

  if (!reference) {
    await tx.productCatalog.update({
      where: {
        id: catalogProductId,
      },
      data: {
        active: false,
      },
    })
    return
  }

  const normalizedImages = normalizeProductPhotos(
    reference.photo ?? null,
    Array.isArray((reference as { photos?: string[] }).photos)
      ? (reference as { photos?: string[] }).photos
      : [],
  )

  await tx.productCatalog.update({
    where: {
      id: catalogProductId,
    },
    data: {
      code: reference.code,
      name: reference.name,
      categoryId: reference.categoryId,
      purchasePrice: Number(reference.purchasePrice),
      salePrice: Number(reference.salePrice),
      minimumStock: reference.minimumStock,
      unit: reference.unit,
      supplierId: reference.supplierId ?? null,
      brandText: reference.brandText ?? null,
      model: reference.model ?? null,
      nextArrivalDate: reference.nextArrivalDate ?? null,
      description: reference.description ?? null,
      photo: normalizedImages.photo,
      photos: normalizedImages.photos,
      active: true,
    },
  })
}

export async function syncCatalogFromLegacyProduct(
  tx: ProductTx,
  productId: string,
) {
  const product = await tx.product.findUnique({
    where: {
      id: productId,
    },
  })

  if (!product?.catalogProductId) {
    return null
  }

  const normalizedImages = normalizeProductPhotos(
    product.photo ?? null,
    Array.isArray(product.photos) ? product.photos : [],
  )

  const catalog = await upsertCatalogFromProduct(
    tx,
    {
      code: product.code,
      name: product.name,
      categoryId: product.categoryId,
      purchasePrice: Number(product.purchasePrice),
      salePrice: Number(product.salePrice),
      minimumStock: product.minimumStock,
      unit: product.unit,
      supplierId: product.supplierId ?? null,
      brandText: product.brandText ?? null,
      model: product.model ?? null,
      nextArrivalDate: product.nextArrivalDate ?? null,
      description: product.description ?? null,
      photo: normalizedImages.photo,
      photos: normalizedImages.photos,
      active: product.active,
    },
    product.catalogProductId,
  )

  await syncCatalogBranchInventory(
    tx,
    catalog.id,
    product.branchId ?? null,
  )

  return catalog
}
