/**
 * Storefront Product Query Builders
 * Prisma-specific WHERE clause builders
 * Lives in infrastructure because it returns Prisma-specific types
 */

import { Prisma } from "@prisma/client"
import type { StorefrontCatalogProductWhereParams } from "../../domain/storefront-product"

/* ============================================================================
 * Source Types (Prisma payloads) - lives here because they're Prisma-specific
 * ============================================================================ */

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

/* ============================================================================
 * WHERE Clause Builders
 * ============================================================================ */

/**
 * Builds the base WHERE clause for storefront catalog products
 */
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

/**
 * Builds the WHERE clause for on-sale products
 */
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
