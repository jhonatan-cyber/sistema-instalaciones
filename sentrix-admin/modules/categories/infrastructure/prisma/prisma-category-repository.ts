import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import type { CategoryInput, ToggleCategoryInput } from "../../domain/category"
import type {
  CategoryResponse,
  CategoryWithCatalogCount,
  ListCategoryRepository,
  GetCategoryRepository,
  CreateCategoryRepository,
  UpdateCategoryRepository,
  DeleteCategoryRepository,
  ToggleCategoryRepository,
} from "../../application/ports/category-repository"
import { getCategorySemanticKey } from "@/modules/categories/domain/services/CategoryDomainService"

const categoryInclude = {
  _count: {
    select: { products: true },
  },
  parent: {
    select: {
      id: true,
      name: true,
    },
  },
  children: {
    select: {
      id: true,
      name: true,
      active: true,
      description: true,
      _count: {
        select: { products: true },
      },
    },
    orderBy: { name: "asc" },
  },
} as const

// ============================================
// PRISMA LIST CATEGORY REPOSITORY
// ============================================

export class PrismaListCategoryRepository implements ListCategoryRepository {
  async list(params: { active?: boolean; search?: string; parentOnly?: boolean }): Promise<CategoryWithCatalogCount[]> {
    const where: Prisma.CategoryWhereInput = {}

    if (params.active !== undefined) {
      where.active = params.active
    }

    if (params.search) {
      where.name = {
        contains: params.search,
        mode: "insensitive",
      }
    }

    // Filter only parent categories if parentOnly is true
    if (params.parentOnly) {
      where.parentId = null
    }

    const categories = await prisma.category.findMany({
      where,
      orderBy: { name: "asc" },
      include: categoryInclude,
    })

    // Get catalog counts from raw SQL
    const catalogCountsRaw = await prisma.$queryRaw`
      SELECT p."categoryId", COUNT(DISTINCT p.catalog_product_id) as count
      FROM products p
      WHERE p.active = true
      GROUP BY p."categoryId"
    `

    const catalogCountMap = new Map(
      Array.from(catalogCountsRaw as Array<{ categoryId: string; count: bigint }>).map((row) => [
        row.categoryId,
        Number(row.count),
      ]),
    )

    const categoriesWithCount = categories.map((category) => ({
      ...category,
      _count: {
        ...category._count,
        products: catalogCountMap.get(category.id) ?? 0,
      },
      children: category.children.map((child) => ({
        ...child,
        _count: {
          ...child._count,
          products: catalogCountMap.get(child.id) ?? 0,
        },
      })),
    }))

    // ponytail: port tipa createdAt/updatedAt como string; Prisma devuelve Date
    return categoriesWithCount as unknown as CategoryWithCatalogCount[]
  }
}

// ============================================
// PRISMA GET CATEGORY REPOSITORY
// ============================================

export class PrismaGetCategoryRepository implements GetCategoryRepository {
  async getById(id: string): Promise<CategoryResponse | null> {
    const category = await prisma.category.findUnique({
      where: { id },
      include: categoryInclude,
    })

    if (!category) return null

    return category as unknown as CategoryResponse
  }
}

// ============================================
// PRISMA CREATE CATEGORY REPOSITORY
// ============================================

export class PrismaCreateCategoryRepository implements CreateCategoryRepository {
  async create(input: CategoryInput): Promise<CategoryResponse> {
    const category = await prisma.category.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        parentId: input.parentId ?? null,
        active: true,
      },
      include: categoryInclude,
    })

    return category as unknown as CategoryResponse
  }

  async findSimilarSibling(parentId: string | null, semanticKey: string): Promise<string | null> {
    const siblings = await prisma.category.findMany({
      where: { parentId },
      select: { id: true, name: true },
    })

    const similar = siblings.find(
      (sibling) => getCategorySemanticKey(sibling.name) === semanticKey,
    )

    return similar?.id ?? null
  }
}

// ============================================
// PRISMA UPDATE CATEGORY REPOSITORY
// ============================================

export class PrismaUpdateCategoryRepository implements UpdateCategoryRepository {
  async getById(id: string): Promise<CategoryResponse | null> {
    const category = await prisma.category.findUnique({
      where: { id },
      include: categoryInclude,
    })

    if (!category) return null

    return category as unknown as CategoryResponse
  }

  async update(id: string, input: CategoryInput): Promise<CategoryResponse> {
    const category = await prisma.category.update({
      where: { id },
      data: {
        name: input.name,
        description: input.description ?? null,
        parentId: input.parentId ?? null,
      },
      include: categoryInclude,
    })

    return category as unknown as CategoryResponse
  }

  async findSimilarSibling(id: string, parentId: string | null, semanticKey: string): Promise<string | null> {
    const siblings = await prisma.category.findMany({
      where: {
        id: { not: id },
        parentId,
      },
      select: { id: true, name: true },
    })

    const similar = siblings.find(
      (sibling) => getCategorySemanticKey(sibling.name) === semanticKey,
    )

    return similar?.id ?? null
  }
}

// ============================================
// PRISMA DELETE CATEGORY REPOSITORY
// ============================================

export class PrismaDeleteCategoryRepository implements DeleteCategoryRepository {
  async getByIdWithCount(
    id: string,
  ): Promise<(CategoryResponse & { _count: { products: number } }) | null> {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { products: true },
        },
      },
    })

    if (!category) return null

    return category as unknown as unknown as CategoryResponse & { _count: { products: number } }
  }

  async delete(
    id: string,
  ): Promise<{ message: string; action: "deleted" | "deactivated" }> {
    const existing = await this.getByIdWithCount(id)

    if (!existing) {
      return { message: "Categoria no encontrada", action: "deleted" }
    }

    if (existing._count.products > 0) {
      // Deactivate instead of delete - cascade to products
      await prisma.$transaction([
        prisma.category.update({
          where: { id },
          data: { active: false },
        }),
        prisma.product.updateMany({
          where: { categoryId: id },
          data: { active: false },
        }),
      ])

      return {
        message:
          "La categoria tiene productos asociados, por lo que se desactivo junto con sus productos.",
        action: "deactivated",
      }
    }

    await prisma.category.delete({
      where: { id },
    })

    return { message: "Categoria eliminada correctamente", action: "deleted" }
  }
}

// ============================================
// PRISMA TOGGLE CATEGORY REPOSITORY
// ============================================

export class PrismaToggleCategoryRepository implements ToggleCategoryRepository {
  async findById(id: string): Promise<CategoryResponse | null> {
    const category = await prisma.category.findUnique({
      where: { id },
      select: {
        id: true,
        active: true,
      },
    })

    if (!category) return null

    return category as unknown as CategoryResponse
  }

  async toggleActive(id: string, input: ToggleCategoryInput): Promise<CategoryResponse> {
    const category = await prisma.category.update({
      where: { id },
      data: { active: input.active },
    })

    // Cascade deactivate products if category is being deactivated
    if (!input.active) {
      await prisma.product.updateMany({
        where: { categoryId: id },
        data: { active: false },
      })
    }

    return category as unknown as CategoryResponse
  }
}
