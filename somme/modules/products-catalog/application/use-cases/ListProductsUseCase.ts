// ListProductsUseCase - Lists products with filtering

import type { IProductRepository, ProductFilter } from "../ports/ProductRepository"
import type { ProductDTO, ProductListQuery } from "../dto/ProductDTO"

export class ListProductsUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(query: ProductListQuery): Promise<ProductDTO[]> {
    const filter: ProductFilter = {
      search: query.search,
      categoryId: query.categoryId,
      subcategoryId: query.subcategoryId,
      supplierId: query.supplierId,
      brandId: query.brandId,
      branchId: query.branchId,
      lowStock: query.lowStock,
      activeOnly: query.activeOnly,
    }

    const products = await this.productRepository.list(filter)

    return products.map((entity) => this.mapToDTO(entity))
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
