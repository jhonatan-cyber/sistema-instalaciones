// AdjustStockUseCase - Adjusts product stock quantity

import type { IProductRepository } from "../ports/ProductRepository"
import type { ProductDTO } from "../dto/ProductDTO"

export interface AdjustStockInput {
  productId: string
  quantity: number // Can be positive (add) or negative (remove)
  reason?: string
}

export class AdjustStockUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(input: AdjustStockInput): Promise<ProductDTO> {
    const { productId, quantity } = input

    if (quantity === 0) {
      throw new Error("Quantity must be non-zero")
    }

    // Check if product exists
    const existing = await this.productRepository.getById(productId)
    if (!existing) {
      throw new Error(`Product with id '${productId}' not found`)
    }

    // Validate stock doesn't go negative
    const newStock = existing.stock + quantity
    if (newStock < 0) {
      throw new Error(`Insufficient stock. Current: ${existing.stock}, requested adjustment: ${quantity}`)
    }

    const updated = await this.productRepository.adjustStock(productId, quantity)

    return this.mapToDTO(updated)
  }

  private mapToDTO(entity: ProductEntity): ProductDTO {
    return {
      id: entity.id,
      code: entity.code,
      name: entity.name,
      categoryId: entity.parentId ?? entity.categoryId,
      category: entity.parent?.name ?? entity.category?.name ?? null,
      subcategoryId: entity.parentId ? entity.categoryId : null,
      subcategory: entity.parentId ? (entity.category?.name ?? null) : null,
      purchasePrice: entity.purchasePrice,
      salePrice: entity.salePrice,
      stock: entity.stock,
      minimumStock: entity.minimumStock,
      unit: entity.unit,
      supplierId: entity.supplierId,
      supplier: entity.supplier ?? null,
      branchId: entity.branchId,
      branchName: entity.branch?.name ?? null,
      brandId: entity.brandId,
      brand: entity.brand?.name ?? entity.brandText ?? null,
      model: entity.model,
      nextArrivalDate: entity.nextArrivalDate
        ? (entity.nextArrivalDate instanceof Date
          ? entity.nextArrivalDate.toISOString()
          : String(entity.nextArrivalDate))
        : null,
      description: entity.description,
      photo: entity.photo,
      photos: Array.isArray(entity.photos) ? entity.photos : [],
      active: entity.active,
      createdAt: entity.createdAt instanceof Date ? entity.createdAt.toISOString() : String(entity.createdAt),
      catalogProductId: entity.catalogProductId,
    }
  }
}

import type { ProductEntity } from "../ports/ProductRepository"
