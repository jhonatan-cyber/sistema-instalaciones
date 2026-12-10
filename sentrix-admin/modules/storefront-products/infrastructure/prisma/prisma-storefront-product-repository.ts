/**
 * Prisma Storefront Product Repository
 * Infrastructure implementation using Prisma
 */

import { prisma } from "@/lib/prisma"
import type {
  ListStorefrontProductsRepository,
  GetStorefrontProductRepository,
  ListOnSaleProductsRepository,
  ListStorefrontBrandsRepository,
  ListStorefrontCategoriesRepository,
} from "../../application/ports/storefront-product-repository"
import type { ListStorefrontProductsParams } from "../../domain/storefront-product"

/* ============================================================================
 * Common Prisma Include
 * ============================================================================ */

const catalogProductInclude = {
  category: {
    include: {
      parent: true,
    },
  },
  brand: true,
  inventories: {
    where: {
      status: "active",
    },
    include: {
      branch: true,
    },
  },
} as const

/* ============================================================================
 * List Storefront Products Repository
 * ============================================================================ */

export class PrismaListStorefrontProductsRepository implements ListStorefrontProductsRepository {
  async list(params: ListStorefrontProductsParams = {}): Promise<{
    products: unknown[]
    total: number
  }> {
    const { search, brandId, categoryId, subcategoryId } = params

    // Build where clause - apply all filters
    const baseWhere: Record<string, unknown> = {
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
    const andClauses: Record<string, unknown>[] = []

    if (search && search.trim()) {
      const normalizedSearch = search.trim()
      andClauses.push({
        OR: [
          { name: { contains: normalizedSearch, mode: "insensitive" } },
          { code: { contains: normalizedSearch, mode: "insensitive" } },
          { model: { contains: normalizedSearch, mode: "insensitive" } },
          { description: { contains: normalizedSearch, mode: "insensitive" } },
          { category: { is: { name: { contains: normalizedSearch, mode: "insensitive" } } } },
          { brand: { is: { name: { contains: normalizedSearch, mode: "insensitive" } } } },
        ],
      })
    }

    // Apply brand filter if provided
    if (brandId && brandId.trim() && brandId !== "all") {
      baseWhere.brandId = brandId
    }

    // Apply subcategory filter if provided
    if (subcategoryId && subcategoryId.trim() && subcategoryId !== "all") {
      andClauses.push({ categoryId: subcategoryId })
    }
    // Apply category filter if provided (parent category + direct subcategories)
    else if (categoryId && categoryId.trim() && categoryId !== "all") {
      const normalizedCategoryId = categoryId.trim()
      andClauses.push({
        OR: [
          { categoryId: normalizedCategoryId },
          { category: { is: { parentId: normalizedCategoryId, active: true } } },
        ],
      })
    }

    if (andClauses.length > 0) {
      baseWhere.AND = andClauses
    }

    const products = await prisma.productCatalog.findMany({
      where: baseWhere,
      include: catalogProductInclude,
      orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    })

    return {
      products: products as unknown[],
      total: products.length,
    }
  }
}

/* ============================================================================
 * Get Storefront Product Repository
 * ============================================================================ */

export class PrismaGetStorefrontProductRepository implements GetStorefrontProductRepository {
  async getById(id: string) {
    const catalogProduct = await prisma.productCatalog.findFirst({
      where: {
        id,
        active: true,
        category: {
          is: {
            active: true,
          },
        },
      },
      include: {
        ...catalogProductInclude,
        compatibilities: {
          include: {
            compatibleProduct: { include: catalogProductInclude },
          },
        },
        compatibleBy: {
          include: {
            product: { include: catalogProductInclude },
          },
        },
      },
    })

    return catalogProduct
  }
}

/* ============================================================================
 * List On-Sale Products Repository
 * ============================================================================ */

export class PrismaListOnSaleProductsRepository implements ListOnSaleProductsRepository {
  async listOnSale() {
    const now = new Date()

    const products = await prisma.productCatalog.findMany({
      where: {
        active: true,
        onSale: true,
        category: { is: { active: true } },
        inventories: { some: { status: "active" } },
        OR: [
          { saleEndDate: null },
          { saleEndDate: { gte: now } },
        ],
      },
      include: catalogProductInclude,
      orderBy: { discountPercent: "desc" },
    })

    return products
  }
}

export class PrismaListStorefrontBrandsRepository implements ListStorefrontBrandsRepository {
  async listBrands() {
    return prisma.brand.findMany({
      where: {
        active: true,
      },
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
        logo: true,
        active: true,
      },
    })
  }
}

export class PrismaListStorefrontCategoriesRepository
  implements ListStorefrontCategoriesRepository
{
  async listCategories() {
    return prisma.category.findMany({
      where: {
        active: true,
        parentId: null,
      },
      select: {
        id: true,
        name: true,
        icon: true,
        description: true,
        active: true,
        parentId: true,
        children: {
          where: { active: true },
          select: {
            id: true,
            name: true,
            icon: true,
            description: true,
            active: true,
            parentId: true,
          },
          orderBy: { name: "asc" },
        },
      },
      orderBy: {
        name: "asc",
      },
    })
  }
}
