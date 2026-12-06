// CreateProductUseCase - Creates a new product in the catalog

import type { IProductRepository, CreateProductData } from "../ports/ProductRepository"
import type { ProductDTO } from "../dto/ProductDTO"

export interface CreateProductInput {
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
  nextArrivalDate?: Date | string | null
  photo?: string
  photos?: string[]
  branchId?: string
  catalogProductId?: string
}

export class CreateProductUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(input: CreateProductInput): Promise<ProductDTO> {
    const data: CreateProductData = {
      code: input.code.trim(),
      name: input.name.trim(),
      categoryId: input.subcategoryId ?? input.categoryId,
      parentId: input.subcategoryId ? input.categoryId : null,
      purchasePrice: input.purchasePrice,
      salePrice: input.salePrice,
      stock: input.stock ?? 0,
      minimumStock: input.minimumStock ?? 0,
      unit: input.unit ?? "unidad",
      supplierId: input.supplierId,
      brandId: input.brandId,
      description: input.description,
      model: input.model,
      nextArrivalDate: input.nextArrivalDate,
      photo: input.photo,
      photos: input.photos ?? [],
      branchId: input.branchId,
      catalogProductId: input.catalogProductId,
    }

    // Check if code already exists
    const existing = await this.productRepository.getByCode(data.code)
    if (existing) {
      throw new Error(`Product with code '${data.code}' already exists`)
    }

    const created = await this.productRepository.create(data)

    return this.mapToDTO(created)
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
