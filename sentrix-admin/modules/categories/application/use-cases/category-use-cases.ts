import {
  assertValidCreateCategoryInput,
  assertValidUpdateCategoryInput,
  assertValidToggleCategoryInput,


} from "../../domain/category"
import type {
  ListCategoryRepository,
  GetCategoryRepository,
  CreateCategoryRepository,
  UpdateCategoryRepository,
  DeleteCategoryRepository,
  ToggleCategoryRepository,
  CategoryListResponse,
  CategoryResponse,
} from "../ports/category-repository"
import {
  getCategorySemanticKey,
  sanitizeCategoryName,
} from "@/modules/categories/domain/services/CategoryDomainService"
import { CategoryNotFoundError, CategoryHasProductsError } from "../../domain/category"





export class ListCategoriesUseCase {
  constructor(private readonly repository: ListCategoryRepository) {}

  async execute(params: { active?: boolean; search?: string; parentOnly?: boolean }): Promise<CategoryListResponse> {
    const categories = await this.repository.list(params)

    return {
      data: categories as CategoryResponse[],
      count: categories.length,
    }
  }
}





export class GetCategoryUseCase {
  constructor(private readonly repository: GetCategoryRepository) {}

  async execute(id: string): Promise<CategoryResponse> {
    const category = await this.repository.getById(id)

    if (!category) {
      throw new CategoryNotFoundError()
    }

    return category
  }
}





export class CreateCategoryUseCase {
  constructor(private readonly repository: CreateCategoryRepository) {}

  async execute(input: unknown): Promise<CategoryResponse> {
    assertValidCreateCategoryInput(input)

    const sanitizedName = sanitizeCategoryName(input.name ?? "")
    const semanticKey = getCategorySemanticKey(sanitizedName)


    if (input.parentId) {
      const similarSibling = await this.repository.findSimilarSibling(input.parentId, semanticKey)

      if (similarSibling) {
        throw new CategoryHasProductsError("Ya existe una subcategoria similar en esta categoria")
      }
    } else {
      const prisma = (await import("@/lib/prisma")).prisma
      const { findCanonicalParentCategoryByName } = await import(
        "@/modules/categories/infrastructure/services/CategoryCanonicalizationService"
      )
      const similarParent = await findCanonicalParentCategoryByName(
        prisma,
        sanitizedName,
      )

      if (similarParent) {
        throw new CategoryHasProductsError(
          "Ya existe una categoria similar. Usa la existente y crea una subcategoria si necesitas mas detalle",
        )
      }
    }

    return this.repository.create({
      name: sanitizedName,
      description: input.description,
      parentId: input.parentId,
    })
  }
}





export class UpdateCategoryUseCase {
  constructor(private readonly repository: UpdateCategoryRepository) {}

  async execute(id: string, input: unknown): Promise<CategoryResponse> {

    const existing = await this.repository.getById(id)
    if (!existing) {
      throw new CategoryNotFoundError()
    }

    assertValidUpdateCategoryInput(input)

    const sanitizedName = sanitizeCategoryName(input.name ?? "")
    const semanticKey = getCategorySemanticKey(sanitizedName)


    const similarSibling = await this.repository.findSimilarSibling(id, input.parentId ?? null, semanticKey)

    if (similarSibling) {
      throw new CategoryHasProductsError(
        input.parentId
          ? "Ya existe una subcategoria similar en esta categoria"
          : "Ya existe una categoria similar. Usa la existente y crea una subcategoria si necesitas mas detalle",
      )
    }

    return this.repository.update(id, {
      name: sanitizedName,
      description: input.description,
      parentId: input.parentId,
    })
  }
}





export class DeleteCategoryUseCase {
  constructor(private readonly repository: DeleteCategoryRepository) {}

  async execute(id: string): Promise<{ message: string; action: "deleted" | "deactivated" }> {
    const existing = await this.repository.getByIdWithCount(id)

    if (!existing) {
      throw new CategoryNotFoundError()
    }

    return this.repository.delete(id)
  }
}





export class ToggleCategoryUseCase {
  constructor(private readonly repository: ToggleCategoryRepository) {}

  async execute(id: string, input: unknown): Promise<CategoryResponse> {
    const existing = await this.repository.findById(id)

    if (!existing) {
      throw new CategoryNotFoundError()
    }

    assertValidToggleCategoryInput(input)

    return this.repository.toggleActive(id, { active: input.active })
  }
}
