// ProductValidators - Input validation for product operations

export interface ProductInput {
  code: string
  name: string
  categoryId: string
  subcategoryId?: string
  purchasePrice: number
  salePrice: number
  stock?: number
  minimumStock?: number
  unit?: string
  supplierId?: string
  brandId?: string
  description?: string
  model?: string
  photo?: string
  photos?: string[]
  branchId?: string
  catalogProductId?: string
}

export interface ProductUpdateInput {
  code?: string
  name?: string
  categoryId?: string
  subcategoryId?: string
  purchasePrice?: number
  salePrice?: number
  stock?: number
  minimumStock?: number
  unit?: string
  supplierId?: string
  brandId?: string
  description?: string
  model?: string
  photo?: string
  photos?: string[]
  branchId?: string
  active?: boolean
}

export function validateProductInput(input: unknown): asserts input is ProductInput {
  if (!input || typeof input !== "object") {
    throw new Error("Input must be an object")
  }

  const obj = input as Record<string, unknown>

  if (typeof obj.code !== "string" || obj.code.trim().length === 0) {
    throw new Error("code is required and must be a non-empty string")
  }

  if (typeof obj.name !== "string" || obj.name.trim().length === 0) {
    throw new Error("name is required and must be a non-empty string")
  }

  if (typeof obj.categoryId !== "string" || obj.categoryId.trim().length === 0) {
    throw new Error("categoryId is required")
  }

  if (typeof obj.purchasePrice !== "number" || obj.purchasePrice < 0) {
    throw new Error("purchasePrice must be a non-negative number")
  }

  if (typeof obj.salePrice !== "number" || obj.salePrice < 0) {
    throw new Error("salePrice must be a non-negative number")
  }

  if (obj.stock !== undefined && (typeof obj.stock !== "number" || !Number.isInteger(obj.stock))) {
    throw new Error("stock must be an integer")
  }

  if (obj.minimumStock !== undefined && (typeof obj.minimumStock !== "number" || !Number.isInteger(obj.minimumStock))) {
    throw new Error("minimumStock must be an integer")
  }

  if (obj.unit !== undefined && typeof obj.unit !== "string") {
    throw new Error("unit must be a string")
  }
}

export function validateUpdateInput(input: unknown): asserts input is ProductUpdateInput {
  if (!input || typeof input !== "object") {
    throw new Error("Input must be an object")
  }

  const obj = input as Record<string, unknown>

  if (obj.code !== undefined && (typeof obj.code !== "string" || obj.code.trim().length === 0)) {
    throw new Error("code must be a non-empty string")
  }

  if (obj.name !== undefined && (typeof obj.name !== "string" || obj.name.trim().length === 0)) {
    throw new Error("name must be a non-empty string")
  }

  if (obj.categoryId !== undefined && (typeof obj.categoryId !== "string" || obj.categoryId.trim().length === 0)) {
    throw new Error("categoryId must be a non-empty string")
  }

  if (obj.purchasePrice !== undefined && (typeof obj.purchasePrice !== "number" || obj.purchasePrice < 0)) {
    throw new Error("purchasePrice must be a non-negative number")
  }

  if (obj.salePrice !== undefined && (typeof obj.salePrice !== "number" || obj.salePrice < 0)) {
    throw new Error("salePrice must be a non-negative number")
  }

  if (obj.stock !== undefined && (typeof obj.stock !== "number" || !Number.isInteger(obj.stock))) {
    throw new Error("stock must be an integer")
  }

  if (obj.minimumStock !== undefined && (typeof obj.minimumStock !== "number" || !Number.isInteger(obj.minimumStock))) {
    throw new Error("minimumStock must be an integer")
  }

  if (obj.active !== undefined && typeof obj.active !== "boolean") {
    throw new Error("active must be a boolean")
  }
}