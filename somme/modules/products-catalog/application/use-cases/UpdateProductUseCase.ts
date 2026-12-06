// UpdateProductUseCase - Updates an existing product

import type { IProductRepository, UpdateProductData } from "../ports/ProductRepository"
import type { ProductDTO } from "../dto/ProductDTO"

export interface UpdateProductInput {
  id: string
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
  nextArrivalDate?: Date | string | null
  photo?: string
  photos?: string[]
  branchId?: string
  active?: boolean
}

export class UpdateProductUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(input: UpdateProductInput): Promise<ProductDTO> {
    const { id, ...updateData } = input

    // Check if product exists
    const existing = await this.productRepository.getById(id)
    if (!existing) {
      throw new Error(`Product with id '${id}' not found`)
    }

    // If updating code, check for duplicates
    if (updateData.code && updateData.code.trim() !== existing.code) {
      const duplicate = await this.productRepository.getByCode(updateData.code.trim())
      if (duplicate && duplicate.id !== id) {
        throw new Error(`Product with code '${updateData.code}' already exists`)
      }
    }

    const data: UpdateProductData = {}
    if (updateData.code !== undefined) data.code = updateData.code.trim()
    if (updateData.name !== undefined) data.name = updateData.name.trim()
    if (updateData.subcategoryId !== undefined) {
      data.categoryId = updateData.subcategoryId
      data.parentId = updateData.categoryId ?? existing.categoryId
    } else {
      if (updateData.categoryId !== undefined) data.categoryId = updateData.categoryId
      if (updateData.categoryId !== undefined) data.parentId = null
    }
    if (updateData.purchasePrice !== undefined) data.purchasePrice = updateData.purchasePrice
    if (updateData.salePrice !== undefined) data.salePrice = updateData.salePrice
    if (updateData.stock !== undefined) data.stock = updateData.stock
    if (updateData.minimumStock !== undefined) data.minimumStock = updateData.minimumStock
    if (updateData.unit !== undefined) data.unit = updateData.unit
    if (updateData.supplierId !== undefined) data.supplierId = updateData.supplierId
    if (updateData.brandId !== undefined) data.brandId = updateData.brandId
    if (updateData.description !== undefined) data.description = updateData.description
    if (updateData.model !== undefined) data.model = updateData.model
    if (updateData.nextArrivalDate !== undefined) data.nextArrivalDate = updateData.nextArrivalDate
    if (updateData.photo !== undefined) data.photo = updateData.photo
    if (updateData.photos !== undefined) data.photos = updateData.photos
    if (updateData.branchId !== undefined) data.branchId = updateData.branchId
    if (updateData.active !== undefined) data.active = updateData.active

    const updated = await this.productRepository.update(id, data)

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
