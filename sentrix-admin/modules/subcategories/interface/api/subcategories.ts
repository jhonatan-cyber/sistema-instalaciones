import type { SubcategoryResponse, SubcategoryListResponse } from "../../application/ports/subcategory-repository"
import {
  ListSubcategoriesUseCase,
  GetSubcategoryUseCase,
  CreateSubcategoryUseCase,
  UpdateSubcategoryUseCase,
  DeleteSubcategoryUseCase,
  ToggleSubcategoryUseCase,
} from "../../application/use-cases/subcategory-use-cases"
import {
  PrismaListSubcategoryRepository,
  PrismaGetSubcategoryRepository,
  PrismaCreateSubcategoryRepository,
  PrismaUpdateSubcategoryRepository,
  PrismaDeleteSubcategoryRepository,
  PrismaToggleSubcategoryRepository,
} from "../../infrastructure/prisma/prisma-subcategory-repository"
import { SubcategoryInput, ToggleSubcategoryInput, SubcategoryValidationError } from "../../domain/subcategory"
import { CategorySchema } from "@/modules/categories/application/validations/category"

export type { SubcategoryInput, ToggleSubcategoryInput }

// Instantiate repositories
const listRepository = new PrismaListSubcategoryRepository()
const getRepository = new PrismaGetSubcategoryRepository()
const createRepository = new PrismaCreateSubcategoryRepository()
const updateRepository = new PrismaUpdateSubcategoryRepository()
const deleteRepository = new PrismaDeleteSubcategoryRepository()
const toggleRepository = new PrismaToggleSubcategoryRepository()

// Instantiate use cases
const listSubcategoriesUseCase = new ListSubcategoriesUseCase(listRepository)
const getSubcategoryUseCase = new GetSubcategoryUseCase(getRepository)
const createSubcategoryUseCase = new CreateSubcategoryUseCase(createRepository, getRepository)
const updateSubcategoryUseCase = new UpdateSubcategoryUseCase(updateRepository)
const deleteSubcategoryUseCase = new DeleteSubcategoryUseCase(deleteRepository)
const toggleSubcategoryUseCase = new ToggleSubcategoryUseCase(toggleRepository)

// ============================================
// API ADAPTER FUNCTIONS
// ============================================

export async function listSubcategories(params: {
  active?: boolean
  parentId?: string
  search?: string
}): Promise<SubcategoryListResponse> {
  return listSubcategoriesUseCase.execute(params)
}

export async function getSubcategory(id: string): Promise<SubcategoryResponse> {
  return getSubcategoryUseCase.execute(id)
}

export async function createSubcategory(input: unknown): Promise<SubcategoryResponse> {
  // Validate with Zod schema from validations.ts
  const validated = CategorySchema.parse(input)

  // Subcategories require a parentId
  if (!validated.parentId) {
    throw new SubcategoryValidationError("Se requiere una categoria padre")
  }

  return createSubcategoryUseCase.execute({
    name: validated.name,
    description: validated.description,
    parentId: validated.parentId,
  })
}

export async function updateSubcategory(id: string, input: unknown): Promise<SubcategoryResponse> {
  // Validate with Zod schema from validations.ts
  const validated = CategorySchema.parse(input)

  return updateSubcategoryUseCase.execute(id, {
    name: validated.name,
    description: validated.description,
    parentId: validated.parentId,
  })
}

export async function deleteSubcategory(
  id: string,
): Promise<{ success: boolean; message: string; action: "deleted" | "deactivated" }> {
  const result = await deleteSubcategoryUseCase.execute(id)

  return {
    success: true,
    message: result.message,
    action: result.action,
  }
}

export async function toggleSubcategory(
  id: string,
  input: unknown,
): Promise<SubcategoryResponse> {
  if (!input || typeof input !== "object") {
    throw new Error("Datos invalidos")
  }

  const data = input as Record<string, unknown>

  if (typeof data.active !== "boolean") {
    throw new Error("El campo 'active' debe ser un valor booleano")
  }

  return toggleSubcategoryUseCase.execute(id, { active: data.active })
}
