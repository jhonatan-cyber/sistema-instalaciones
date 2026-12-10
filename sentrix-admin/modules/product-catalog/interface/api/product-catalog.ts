import { ListProductCatalogUseCase } from "../../application/use-cases/product-catalog-use-cases"
import { UpdateProductPromotionUseCase } from "../../application/use-cases/update-promotion-use-case"
import { PrismaProductCatalogQueryRepository } from "../../infrastructure/prisma/prisma-product-catalog-repository"
import { PrismaProductCatalogCommandRepository } from "../../infrastructure/prisma/prisma-product-catalog-repository"

const queryRepository = new PrismaProductCatalogQueryRepository()
const commandRepository = new PrismaProductCatalogCommandRepository()
const listProductCatalogUseCase = new ListProductCatalogUseCase(queryRepository)
const updateProductPromotionUseCase = new UpdateProductPromotionUseCase(commandRepository)

export async function listProductCatalog(params: { search?: string; limit?: number }) {
  return listProductCatalogUseCase.execute(params)
}

export async function updateProductPromotion(params: {
  id: string
  onSale: boolean
  discountPercent?: number | null
  originalPrice?: number | null
  salePrice?: number
  saleEndDate?: string | null
}) {
  const saleEndDate = params.saleEndDate
    ? new Date(params.saleEndDate)
    : undefined

  return updateProductPromotionUseCase.execute({
    id: params.id,
    onSale: params.onSale,
    discountPercent: params.discountPercent,
    originalPrice: params.originalPrice,
    salePrice: params.salePrice,
    saleEndDate,
  })
}

// Re-export types for convenience
export type {
  ProductCatalogResponse,
} from "../../application/ports/product-catalog-repository"