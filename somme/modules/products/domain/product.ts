import { CreateProductSchema, UpdateProductSchema } from "./product-schema";

export type ProductStatus = "active" | "inactive"

export function assertValidProductStatus(status: unknown): status is ProductStatus {
  return typeof status === "string" && ["active", "inactive"].includes(status)
}

export type ProductInput = {
  code?: string
  name: string
  sn?: string | null
  categoryId: string
  parentId?: string | null
  purchasePrice?: number
  salePrice: number
  stock?: number
  minimumStock?: number
  unit?: string
  supplierId?: string | null
  brandId?: string | null
  brand?: string | null
  model?: string | null
  nextArrivalDate?: string | Date | null
  description?: string | null
  photo?: string | null
  photos?: string[]
  active?: boolean
  branchId?: string | null; // For selecting which branch to update active status
  createdByUserId?: string | null
};

export function assertValidCreateProductInput(
  input: unknown,
): asserts input is ProductInput {
  if (!input || typeof input !== "object") {
    throw new ProductDomainError("INVALID_INPUT", "Datos de producto inválidos")
  }

  const result = CreateProductSchema.safeParse(input);
  if (!result.success)
    throw new ProductDomainError(
      "INVALID_INPUT",
      result.error.issues[0]?.message ?? "Datos de producto inválidos",
    );

  const data = input as Record<string, unknown>

  if (!data.name || typeof data.name !== "string") {
    throw new ProductDomainError("INVALID_NAME", "El nombre es requerido")
  }

  if (!data.categoryId || typeof data.categoryId !== "string") {
    throw new ProductDomainError("INVALID_CATEGORY", "La categoría es requerida")
  }

  if (data.salePrice === undefined || typeof data.salePrice !== "number") {
    throw new ProductDomainError("INVALID_PRICE", "El precio de venta es requerido")
  }
}

export function assertValidUpdateProductInput(
  input: unknown,
): asserts input is Partial<ProductInput> {
  if (!input || typeof input !== "object") {
    throw new ProductDomainError("INVALID_INPUT", "Datos de producto inválidos")
  }
  const result = UpdateProductSchema.safeParse(input);
  if (!result.success)
    throw new ProductDomainError(
      "INVALID_INPUT",
      result.error.issues[0]?.message ?? "Datos de producto inválidos",
    );
}

export class ProductDomainError extends Error {
  constructor(
    public code: string,
    public message: string,
  ) {
    super(message)
    this.name = "ProductDomainError"
  }
}

export function isProductDomainError(error: unknown): error is ProductDomainError {
  return error instanceof ProductDomainError
}
