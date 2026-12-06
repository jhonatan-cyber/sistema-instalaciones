import {
  assertValidCreateProductInput,
  assertValidUpdateProductInput,
  ProductInput,
  isProductDomainError,
  ProductDomainError,
} from "../../domain/product"
import type {
  CreateProductRepository,
  UpdateProductRepository,
  ProductQueryRepository,
  ProductExportItem,
  ProductHistoryEntry,
  ProductListResponse,
  ProductResponse,
  ProductStatsRepository,
  ProductStatsResponse,
} from "../ports/product-repository"

export class ListProductsUseCase {
  constructor(private readonly repository: ProductQueryRepository) {}

  async execute(params: {
    search?: string
    categoryId?: string
    subcategoryId?: string
    supplierId?: string
    brandId?: string
    branchId?: string
    lowStock?: boolean
    page?: number
    limit?: number
    grouped?: boolean
    customerPriceMultiplier?: number
  }): Promise<ProductListResponse> {
    return this.repository.list(params)
  }
}

export class GetProductUseCase {
  constructor(private readonly repository: ProductQueryRepository) {}

  async execute(id: string, branchId?: string): Promise<ProductResponse | null> {
    return this.repository.getById(id, branchId)
  }
}

export class CreateProductUseCase {
  constructor(private readonly repository: CreateProductRepository) {}

  async execute(input: unknown): Promise<ProductResponse> {
    try {
      assertValidCreateProductInput(input)
    } catch (error) {
      if (isProductDomainError(error)) {
        throw error
      }
      throw new ProductDomainError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.create(input as ProductInput)
  }
}

export class UpdateProductUseCase {
  constructor(private readonly repository: UpdateProductRepository) {}

  async execute(id: string, input: unknown, userId?: string): Promise<ProductResponse> {
    try {
      assertValidUpdateProductInput(input)
    } catch (error) {
      if (isProductDomainError(error)) {
        throw error
      }
      throw new ProductDomainError(
        "INVALID_INPUT",
        error instanceof Error ? error.message : "Datos inválidos",
      )
    }

    return this.repository.update(id, input as Partial<ProductInput>, userId)
  }
}

export class DeleteProductUseCase {
  constructor(private readonly repository: UpdateProductRepository) {}

  async execute(id: string): Promise<{ message: string; deletedProducts: number; deletedCatalog: boolean }> {
    return this.repository.delete(id)
  }
}

export class GetProductHistoryUseCase {
  constructor(private readonly repository: ProductQueryRepository) {}

  async execute(id: string, limit = 80): Promise<ProductHistoryEntry[] | null> {
    return this.repository.getHistory(id, limit)
  }
}

export class ListProductsForExportUseCase {
  constructor(private readonly repository: ProductQueryRepository) {}

  async execute(params: {
    search?: string
    categoryId?: string | null
    supplierId?: string | null
    branchId?: string | null
  }): Promise<ProductExportItem[]> {
    return this.repository.listForExport(params)
  }
}

export class ToggleProductActiveUseCase {
  constructor(private readonly repository: UpdateProductRepository) {}

  async execute(id: string, active: boolean, branchId?: string): Promise<ProductResponse> {
    return this.repository.toggleActive(id, active, branchId)
  }
}

export class GetProductStatsUseCase {
  constructor(private readonly repository: ProductStatsRepository) {}

  async execute(filters?: Parameters<ProductStatsRepository["getStats"]>[0]): Promise<ProductStatsResponse> {
    return this.repository.getStats(filters)
  }
}
