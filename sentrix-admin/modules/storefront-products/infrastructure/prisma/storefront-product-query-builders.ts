





import { Prisma } from "@prisma/client"
import type { StorefrontCatalogProductWhereParams } from "../../domain/storefront-product"





export type StorefrontCatalogProductSource = Prisma.ProductCatalogGetPayload<{
  include: {
    category: {
      include: {
        parent: true
      }
    }
    brand: true
    inventories: {
      include: {
        branch: true
      }
    }
  }
}>








export function buildStorefrontCatalogProductWhere(
  params: StorefrontCatalogProductWhereParams = {},
): Prisma.ProductCatalogWhereInput {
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

  const normalizedSearch = params.search?.trim()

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




export function buildOnSaleProductWhere(): Prisma.ProductCatalogWhereInput {
  const now = new Date()

  return {
    active: true,
    onSale: true,
    category: { is: { active: true } },
    inventories: { some: { status: "active" } },
    OR: [
      { saleEndDate: null },
      { saleEndDate: { gte: now } },
    ],
  }
}
