import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import type { SubcategoryInput, ToggleSubcategoryInput } from "../../domain/subcategory"
import type {
  SubcategoryResponse,
  ListSubcategoryRepository,
  GetSubcategoryRepository,
  CreateSubcategoryRepository,
  UpdateSubcategoryRepository,
  DeleteSubcategoryRepository,
  ToggleSubcategoryRepository,
} from "../../application/ports/subcategory-repository"
import { getCategorySemanticKey } from "@/modules/categories/domain/services/CategoryDomainService"

const subcategoryInclude = {
  _count: {
    select: { subProducts: true },
  },
  parent: {
    select: {
      id: true,
      name: true,
    },
  },
} as const

// ============================================
// PRISMA LIST SUBCATEGORY REPOSITORY
// ============================================

export class PrismaListSubcategoryRepository implements ListSubcategoryRepository {
  async list(params: { active?: boolean; parentId?: string; search?: string }): Promise<SubcategoryResponse[]> {
    const where: Prisma.CategoryWhereInput = {
      parentId: { not: null },
    }

    if (params.active !== undefined) {
      where.active = params.active
    }

    if (params.parentId) {
      where.parentId = params.parentId
    }

    if (params.search) {
      where.name = {
        contains: params.search,
        mode: "insensitive",
      }
    }

    const subcategories = await prisma.category.findMany({
      where,
      orderBy: { name: "asc" },
      include: subcategoryInclude,
    })

    // ponytail: port tipa fechas como string; Prisma devuelve Date
    return subcategories as unknown as SubcategoryResponse[]
  }
}

// ============================================
// PRISMA GET SUBCATEGORY REPOSITORY
// ============================================

export class PrismaGetSubcategoryRepository implements GetSubcategoryRepository {
  async getById(id: string): Promise<SubcategoryResponse | null> {
    const subcategory = await prisma.category.findUnique({
      where: { id },
      include: subcategoryInclude,
    })

    if (!subcategory) return null

    return subcategory as unknown as SubcategoryResponse
  }
}

// ============================================
// PRISMA CREATE SUBCATEGORY REPOSITORY
// ============================================

export class PrismaCreateSubcategoryRepository implements CreateSubcategoryRepository {
  async create(input: SubcategoryInput): Promise<SubcategoryResponse> {
    const subcategory = await prisma.category.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        parentId: input.parentId,
        active: true,
      },
      include: subcategoryInclude,
    })

    return subcategory as unknown as SubcategoryResponse
  }

  async findSimilarSibling(parentId: string, semanticKey: string): Promise<string | null> {
    const siblings = await prisma.category.findMany({
      where: { parentId },
      select: { id: true, name: true },
    })

    const similar = siblings.find(
      (sibling) => getCategorySemanticKey(sibling.name) === semanticKey,
    )

    return similar?.id ?? null
  }

  async findParentById(parentId: string): Promise<{ id: string; name: string; parentId: string | null } | null> {
    const parent = await prisma.category.findUnique({
      where: { id: parentId },
      select: { id: true, name: true, parentId: true },
    })

    return parent as { id: string; name: string; parentId: string | null } | null
  }
}

// ============================================
// PRISMA UPDATE SUBCATEGORY REPOSITORY
// ============================================

export class PrismaUpdateSubcategoryRepository implements UpdateSubcategoryRepository {
  async getById(id: string): Promise<SubcategoryResponse | null> {
    const subcategory = await prisma.category.findUnique({
      where: { id },
      include: subcategoryInclude,
    })

    if (!subcategory) return null

    return subcategory as unknown as SubcategoryResponse
  }

  async update(id: string, input: Partial<SubcategoryInput>): Promise<SubcategoryResponse> {
    const data: Prisma.CategoryUncheckedUpdateInput = {}

    if (input.name !== undefined) {
      data.name = input.name
    }

    if (input.description !== undefined) {
      data.description = input.description
    }

    if (input.parentId !== undefined) {
      data.parentId = input.parentId
    }

    const subcategory = await prisma.category.update({
      where: { id },
      data,
      include: subcategoryInclude,
    })

    return subcategory as unknown as SubcategoryResponse
  }

  async findSimilarSibling(id: string, parentId: string, semanticKey: string): Promise<string | null> {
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

  async findParentById(parentId: string): Promise<{ id: string; name: string; parentId: string | null } | null> {
    const parent = await prisma.category.findUnique({
      where: { id: parentId },
      select: { id: true, name: true, parentId: true },
    })

    return parent as { id: string; name: string; parentId: string | null } | null
  }
}

// ============================================
// PRISMA DELETE SUBCATEGORY REPOSITORY
// ============================================

export class PrismaDeleteSubcategoryRepository implements DeleteSubcategoryRepository {
  async getByIdWithCount(
    id: string,
  ): Promise<(SubcategoryResponse & { _count: { subProducts: number } }) | null> {
    const subcategory = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { subProducts: true },
        },
      },
    })

    if (!subcategory) return null

    return subcategory as unknown as SubcategoryResponse & { _count: { subProducts: number } }
  }

  async delete(
    id: string,
  ): Promise<{ message: string; action: "deleted" | "deactivated" }> {
    const existing = await this.getByIdWithCount(id)

    if (!existing) {
      return { message: "Subcategoria no encontrada", action: "deleted" }
    }

    if (existing._count.subProducts > 0) {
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
          "La subcategoria tiene productos asociados, por lo que se desactivo junto con sus productos.",
        action: "deactivated",
      }
    }

    await prisma.category.delete({
      where: { id },
    })

    return { message: "Subcategoria eliminada correctamente", action: "deleted" }
  }
}

// ============================================
// PRISMA TOGGLE SUBCATEGORY REPOSITORY
// ============================================

export class PrismaToggleSubcategoryRepository implements ToggleSubcategoryRepository {
  async findById(id: string): Promise<SubcategoryResponse | null> {
    const subcategory = await prisma.category.findUnique({
      where: { id },
      select: {
        id: true,
        active: true,
      },
    })

    if (!subcategory) return null

    return subcategory as unknown as SubcategoryResponse
  }

  async toggleActive(id: string, input: ToggleSubcategoryInput): Promise<SubcategoryResponse> {
    const subcategory = await prisma.category.update({
      where: { id },
      data: { active: input.active },
      include: subcategoryInclude,
    })

    // Cascade deactivate products if subcategory is being deactivated
    if (!input.active) {
      await prisma.product.updateMany({
        where: { categoryId: id },
        data: { active: false },
      })
    }

    return subcategory as unknown as SubcategoryResponse
  }
}