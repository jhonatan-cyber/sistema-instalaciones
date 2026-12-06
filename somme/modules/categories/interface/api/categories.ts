import type { CategoryResponse, CategoryListResponse } from "../../application/ports/category-repository"
import {
  ListCategoriesUseCase,
  GetCategoryUseCase,
  CreateCategoryUseCase,
  UpdateCategoryUseCase,
  DeleteCategoryUseCase,
  ToggleCategoryUseCase,
} from "../../application/use-cases/category-use-cases"
import {
  PrismaListCategoryRepository,
  PrismaGetCategoryRepository,
  PrismaCreateCategoryRepository,
  PrismaUpdateCategoryRepository,
  PrismaDeleteCategoryRepository,
  PrismaToggleCategoryRepository,
} from "../../infrastructure/prisma/prisma-category-repository"
import { CategoryInput, ToggleCategoryInput } from "../../domain/category"
import { CategorySchema } from "@/modules/categories/application/validations/category"
import { ZodError } from "zod"

export type { CategoryInput, ToggleCategoryInput }

// Instantiate repositories
const listRepository = new PrismaListCategoryRepository()
const getRepository = new PrismaGetCategoryRepository()
const createRepository = new PrismaCreateCategoryRepository()
const updateRepository = new PrismaUpdateCategoryRepository()
const deleteRepository = new PrismaDeleteCategoryRepository()
const toggleRepository = new PrismaToggleCategoryRepository()

// Instantiate use cases
const listCategoriesUseCase = new ListCategoriesUseCase(listRepository)
const getCategoryUseCase = new GetCategoryUseCase(getRepository)
const createCategoryUseCase = new CreateCategoryUseCase(createRepository)
const updateCategoryUseCase = new UpdateCategoryUseCase(updateRepository)
const deleteCategoryUseCase = new DeleteCategoryUseCase(deleteRepository)
const toggleCategoryUseCase = new ToggleCategoryUseCase(toggleRepository)

// ============================================
// API ADAPTER FUNCTIONS
// ============================================

export async function listCategories(params: {
  active?: boolean
  search?: string
  parentOnly?: boolean
}): Promise<CategoryListResponse> {
  return listCategoriesUseCase.execute(params)
}

export async function getCategory(id: string): Promise<CategoryResponse> {
  return getCategoryUseCase.execute(id)
}

export async function createCategory(input: unknown): Promise<CategoryResponse> {
  // Validate with Zod schema from validations.ts
  const validated = CategorySchema.parse(input)

  return createCategoryUseCase.execute({
    name: validated.name,
    description: validated.description,
    parentId: validated.parentId,
  })
}

export async function updateCategory(id: string, input: unknown): Promise<CategoryResponse> {
  // Validate with Zod schema from validations.ts
  const validated = CategorySchema.parse(input)

  return updateCategoryUseCase.execute(id, {
    name: validated.name,
    description: validated.description,
    parentId: validated.parentId,
  })
}

export async function deleteCategory(
  id: string,
): Promise<{ success: boolean; message: string; action: "deleted" | "deactivated" }> {
  const result = await deleteCategoryUseCase.execute(id)

  return {
    success: true,
    message: result.message,
    action: result.action,
  }
}

export async function toggleCategory(
  id: string,
  input: unknown,
): Promise<CategoryResponse> {
  if (!input || typeof input !== "object") {
    throw new Error("Datos invalidos")
  }

  const data = input as Record<string, unknown>

  if (typeof data.active !== "boolean") {
    throw new Error("El campo 'active' debe ser un valor booleano")
  }

  return toggleCategoryUseCase.execute(id, { active: data.active })
}