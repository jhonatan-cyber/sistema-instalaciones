import type { SubcategoryInput, ToggleSubcategoryInput } from "../../domain/subcategory"

// ============================================
// RESPONSE TYPES
// ============================================

export interface SubcategoryResponse {
  id: string
  name: string
  description: string | null
  parentId: string | null
  active: boolean
  createdAt: string
  updatedAt: string
  _count: {
    subProducts: number
  }
  parent?: {
    id: string
    name: string
  } | null
}

export interface SubcategoryListResponse {
  data: SubcategoryResponse[]
  count: number
}

// ============================================
// REPOSITORY INTERFACES
// ============================================

export interface ListSubcategoryRepository {
  list(params: {
    active?: boolean
    parentId?: string
    search?: string
  }): Promise<SubcategoryResponse[]>
}

export interface GetSubcategoryRepository {
  getById(id: string): Promise<SubcategoryResponse | null>
}

export interface CreateSubcategoryRepository {
  create(input: SubcategoryInput): Promise<SubcategoryResponse>
  findSimilarSibling(parentId: string, semanticKey: string): Promise<string | null>
  findParentById(parentId: string): Promise<{ id: string; name: string; parentId: string | null } | null>
}

export interface UpdateSubcategoryRepository {
  getById(id: string): Promise<SubcategoryResponse | null>
  update(id: string, input: Partial<SubcategoryInput>): Promise<SubcategoryResponse>
  findSimilarSibling(id: string, parentId: string, semanticKey: string): Promise<string | null>
  findParentById(parentId: string): Promise<{ id: string; name: string; parentId: string | null } | null>
}

export interface ToggleSubcategoryRepository {
  toggleActive(id: string, input: ToggleSubcategoryInput): Promise<SubcategoryResponse>
  findById(id: string): Promise<SubcategoryResponse | null>
}

export interface DeleteSubcategoryRepository {
  delete(id: string): Promise<{ message: string; action: "deleted" | "deactivated" }>
  getByIdWithCount(id: string): Promise<(SubcategoryResponse & { _count: { subProducts: number } }) | null>
}
