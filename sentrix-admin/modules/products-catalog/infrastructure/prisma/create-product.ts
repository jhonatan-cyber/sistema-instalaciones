/**
 * Create Product - Infrastructure layer
 * Migrated from lib/products/create-product.ts
 */

import { Prisma } from "@prisma/client"

type ProductTx = Omit<
  Prisma.TransactionClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>

type CreateCatalogProductInput = {
  code: string
  name: string
  categoryId: string
  parentId?: string | null
  purchasePrice: number
  salePrice: number
  minimumStock: number
  unit: string
  supplierId?: string | null
  brandId?: string | null
  brandText?: string | null
  model?: string | null
  sn?: string | null
  nextArrivalDate?: Date | string | null
  description?: string | null
  photo?: string | null
  photos?: string[]
  catalogProductId: string
  branchIds: string[]
  createdByUserId?: string | null
}

function buildLegacyProductCreateData(
  input: CreateCatalogProductInput,
  branchId: string | null,
) {
  return {
    code: input.code,
    name: input.name,
    categoryId: input.categoryId,
    parentId: input.parentId ?? null,
    purchasePrice: input.purchasePrice,
    salePrice: input.salePrice,
    stock: 0,
    minimumStock: input.minimumStock,
    unit: input.unit,
    supplierId: input.supplierId ?? null,
    branchId,
    brandId: input.brandId ?? null,
    brandText: input.brandText ?? null,
    model: input.model ?? null,
    sn: input.sn ?? null,
    nextArrivalDate: input.nextArrivalDate ? new Date(input.nextArrivalDate) : null,
    description: input.description ?? null,
    photo: input.photo ?? null,
    photos: input.photos ?? [],
    catalogProductId: input.catalogProductId,
    createdByUserId: input.createdByUserId ?? null,
    active: true,
  }
}

export async function createCatalogProductWithBranchCoverage(
  tx: ProductTx,
  input: CreateCatalogProductInput,
) {
  if (input.branchIds.length === 0) {
    const createdProduct = await tx.product.create({
      data: buildLegacyProductCreateData(input, null),
      include: {
        category: true,
        parent: true,
        supplier: true,
        branch: true,
        brand: true,
        createdByUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    await tx.productBranchInventory.create({
      data: {
        productCatalogId: input.catalogProductId,
        branchId: null,
        stock: 0,
        status: "active",
      },
    })

    return createdProduct
  }

  const [primaryBranchId, ...remainingBranchIds] = input.branchIds

  const createdProduct = await tx.product.create({
    data: buildLegacyProductCreateData(input, primaryBranchId),
    include: {
      category: true,
      parent: true,
      supplier: true,
      branch: true,
      brand: true,
      createdByUser: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  })

  if (remainingBranchIds.length > 0) {
    await tx.product.createMany({
      data: remainingBranchIds.map((branchId) => buildLegacyProductCreateData(input, branchId)),
    })
  }

  await tx.productBranchInventory.createMany({
    data: input.branchIds.map((branchId) => ({
      productCatalogId: input.catalogProductId,
      branchId,
      stock: 0,
      status: "active",
    })),
  })

  return createdProduct
}
