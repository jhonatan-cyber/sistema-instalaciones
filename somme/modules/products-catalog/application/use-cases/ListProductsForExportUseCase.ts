// ListProductsForExportUseCase - Lists products for export (CSV/Excel)

import type { IProductRepository, ProductFilter } from "../ports/ProductRepository"
import type { ProductExportDTO } from "../dto/ProductDTO"

export class ListProductsForExportUseCase {
  constructor(private readonly productRepository: IProductRepository) {}

  async execute(params: {
    search?: string
    categoryId?: string | null
    supplierId?: string | null
    branchId?: string | null
  }): Promise<ProductExportDTO[]> {
    const filter: ProductFilter = {
      search: params.search,
      categoryId: params.categoryId,
      supplierId: params.supplierId,
      branchId: params.branchId,
      activeOnly: true,
    }

    return this.productRepository.listForExport(filter)
  }
}