import type { CategoryInput, ToggleCategoryInput } from "../../domain/category"

// ============================================
// RESPONSE TYPES
// ============================================

export interface CategoryResponse {
  id: string
  name: string
  description: string | null
  parentId: string | null
  active: boolean
  createdAt: string
  updatedAt: string
  _count: {
    products: number
  }
  parent?: {
    id: string
    name: string
  } | null
  children?: Array<{
    id: string
    name: string
    active: boolean
    description: string | null
    _count: {
      products: number
    }
  }>
}

export interface CategoryListResponse {
  data: CategoryResponse[]
  count: number
}

export interface CategoryWithCatalogCount {
  id: string
  name: string
  description: string | null
  parentId: string | null
  active: boolean
  createdAt: string
  updatedAt: string
  _count: {
    products: number
  }
  parent?: {
    id: string
    name: string
  } | null
  children?: Array<{
    id: string
    name: string
    active: boolean
    description: string | null
    _count: {
      products: number
    }
  }>
}

// ============================================
// REPOSITORY INTERFACES
// ============================================

export interface ListCategoryRepository {
  list(params: {
    active?: boolean
    search?: string
    parentOnly?: boolean
  }): Promise<CategoryWithCatalogCount[]>
}

export interface GetCategoryRepository {
  getById(id: string): Promise<CategoryResponse | null>
}

export interface CreateCategoryRepository {
  create(input: CategoryInput): Promise<CategoryResponse>
  findSimilarSibling(parentId: string | null, semanticKey: string): Promise<string | null>
}

export interface UpdateCategoryRepository {
  getById(id: string): Promise<CategoryResponse | null>
  update(id: string, input: CategoryInput): Promise<CategoryResponse>
  findSimilarSibling(id: string, parentId: string | null, semanticKey: string): Promise<string | null>
}

export interface DeleteCategoryRepository {
  delete(id: string): Promise<{ message: string; action: "deleted" | "deactivated" }>
  getByIdWithCount(id: string): Promise<(CategoryResponse & { _count: { products: number } }) | null>
}

export interface ToggleCategoryRepository {
  toggleActive(id: string, input: ToggleCategoryInput): Promise<CategoryResponse>
  findById(id: string): Promise<CategoryResponse | null>
}