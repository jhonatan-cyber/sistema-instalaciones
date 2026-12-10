import {
  assertValidCreateSubcategoryInput,
  assertValidUpdateSubcategoryInput,
  assertValidToggleSubcategoryInput,
  SubcategoryInput,

} from "../../domain/subcategory"
import type {
  ListSubcategoryRepository,
  GetSubcategoryRepository,
  CreateSubcategoryRepository,
  UpdateSubcategoryRepository,
  DeleteSubcategoryRepository,
  ToggleSubcategoryRepository,
  SubcategoryListResponse,
  SubcategoryResponse,
} from "../ports/subcategory-repository"
import {
  getCategorySemanticKey,
  sanitizeCategoryName,
} from "@/modules/categories/domain/services/CategoryDomainService"
import {
  SubcategoryNotFoundError,
  SubcategoryDuplicateError,
  SubcategoryValidationError,
  SubcategoryParentNotFoundError,
} from "../../domain/subcategory"





export class ListSubcategoriesUseCase {
  constructor(private readonly repository: ListSubcategoryRepository) {}

  async execute(params: { active?: boolean; parentId?: string; search?: string }): Promise<SubcategoryListResponse> {
    const subcategories = await this.repository.list(params)

    return {
      data: subcategories as SubcategoryResponse[],
      count: subcategories.length,
    }
  }
}





export class GetSubcategoryUseCase {
  constructor(private readonly repository: GetSubcategoryRepository) {}

  async execute(id: string): Promise<SubcategoryResponse> {
    const subcategory = await this.repository.getById(id)

    if (!subcategory) {
      throw new SubcategoryNotFoundError()
    }

    return subcategory
  }
}





export class CreateSubcategoryUseCase {
  constructor(
    private readonly repository: CreateSubcategoryRepository,
    private readonly getRepository: GetSubcategoryRepository,
  ) {}

  async execute(input: unknown): Promise<SubcategoryResponse> {
    assertValidCreateSubcategoryInput(input)


    const parent = await this.repository.findParentById(input.parentId)
    if (!parent) {
      throw new SubcategoryParentNotFoundError("Categoria padre no encontrada")
    }

    if (parent.parentId) {
      throw new SubcategoryValidationError("La categoria padre debe ser una categoria principal")
    }

    const sanitizedName = sanitizeCategoryName(input.name)
    const semanticKey = getCategorySemanticKey(sanitizedName)


    const similarSibling = await this.repository.findSimilarSibling(input.parentId, semanticKey)
    if (similarSibling) {
      throw new SubcategoryDuplicateError("Ya existe una subcategoria similar en esta categoria")
    }


    const prisma = (await import("@/lib/prisma")).prisma
    const { ensureCanonicalSubcategory } = await import(
      "@/modules/categories/infrastructure/services/CategoryCanonicalizationService"
    )
    const subcategory = await ensureCanonicalSubcategory(
      prisma,
      input.parentId,
      sanitizedName,
      input.description ?? null,
    )


    const hydrated = await this.getRepository.getById(subcategory.id)
    if (!hydrated) {
      throw new SubcategoryNotFoundError()
    }

    return hydrated
  }
}





export class UpdateSubcategoryUseCase {
  constructor(private readonly repository: UpdateSubcategoryRepository) {}

  async execute(id: string, input: unknown): Promise<SubcategoryResponse> {

    const existing = await this.repository.getById(id)
    if (!existing) {
      throw new SubcategoryNotFoundError()
    }

    assertValidUpdateSubcategoryInput(input)

    const data = input as Partial<SubcategoryInput>


    if (data.name) {
      const sanitizedName = sanitizeCategoryName(data.name)
      const semanticKey = getCategorySemanticKey(sanitizedName)
      const parentId = data.parentId ?? existing.parentId

      if (parentId) {
        const similarSibling = await this.repository.findSimilarSibling(id, parentId, semanticKey)
        if (similarSibling) {
          throw new SubcategoryDuplicateError("Ya existe una subcategoria similar en esta categoria")
        }
      }
    }

    if (data.parentId) {
      const parent = await this.repository.findParentById(data.parentId)
      if (!parent) {
        throw new SubcategoryParentNotFoundError("Categoria padre no encontrada")
      }

      if (parent.parentId) {
        throw new SubcategoryValidationError("La categoria padre debe ser una categoria principal")
      }
    }

    return this.repository.update(id, data)
  }
}





export class DeleteSubcategoryUseCase {
  constructor(private readonly repository: DeleteSubcategoryRepository) {}

  async execute(id: string): Promise<{ message: string; action: "deleted" | "deactivated" }> {
    const existing = await this.repository.getByIdWithCount(id)

    if (!existing) {
      throw new SubcategoryNotFoundError()
    }

    return this.repository.delete(id)
  }
}





export class ToggleSubcategoryUseCase {
  constructor(private readonly repository: ToggleSubcategoryRepository) {}

  async execute(id: string, input: unknown): Promise<SubcategoryResponse> {
    const existing = await this.repository.findById(id)

    if (!existing) {
      throw new SubcategoryNotFoundError()
    }

    assertValidToggleSubcategoryInput(input)

    return this.repository.toggleActive(id, { active: input.active })
  }
}
