import { prisma } from "@/lib/prisma"
import type {
  ProductCatalogQueryRepository,
  ProductCatalogCommandRepository,
  ProductCatalogResponse,
} from "../../application/ports/product-catalog-repository"

export class PrismaProductCatalogQueryRepository implements ProductCatalogQueryRepository {
  async list(params: {
    search?: string
    limit?: number
  }): Promise<{ data: ProductCatalogResponse[]; count: number }> {
    const { search, limit = 200 } = params

    const products = await prisma.productCatalog.findMany({
      where: {
        active: true,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { code: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        code: true,
        name: true,
        salePrice: true,
        originalPrice: true,
        discountPercent: true,
        onSale: true,
        saleStartDate: true,
        saleEndDate: true,
        photo: true,
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true, logo: true } },
      },
      orderBy: [{ onSale: "desc" }, { name: "asc" }],
      take: limit,
    })

    return {
      data: products.map(
        (p): ProductCatalogResponse => ({
          id: p.id,
          code: p.code ?? "",
          name: p.name,
          salePrice: Number(p.salePrice ?? 0),
          originalPrice: p.originalPrice == null ? null : Number(p.originalPrice),
          discountPercent: p.discountPercent ?? null,
          onSale: p.onSale ?? false,
          saleStartDate: p.saleStartDate?.toISOString() ?? null,
          saleEndDate: p.saleEndDate?.toISOString() ?? null,
          photo: p.photo ?? null,
          category: p.category ? { id: p.category.id, name: p.category.name } : { id: "", name: "" },
          brand: p.brand
            ? { id: p.brand.id, name: p.brand.name, logo: p.brand.logo ?? null }
            : { id: "", name: "", logo: null },
        }),
      ),
      count: products.length,
    }
  }
}

export class PrismaProductCatalogCommandRepository
  implements ProductCatalogCommandRepository
{
  async updatePromotion(params: {
    id: string
    onSale: boolean
    discountPercent?: number | null
    originalPrice?: number | null
    salePrice?: number
    saleEndDate?: Date | null
  }): Promise<{
    id: string
    name: string
    salePrice: number
    originalPrice: number | null
    discountPercent: number | null
    onSale: boolean
    saleStartDate: string | null
    saleEndDate: string | null
  }> {
    const product = await prisma.productCatalog.update({
      where: { id: params.id },
      data: {
        onSale: params.onSale,
        discountPercent: params.onSale && params.discountPercent ? params.discountPercent : null,
        originalPrice: params.onSale && params.originalPrice ? params.originalPrice : null,
        salePrice: params.salePrice,
        saleStartDate: params.onSale ? new Date() : null,
        saleEndDate: params.onSale && params.saleEndDate ? params.saleEndDate : null,
      },
      select: {
        id: true,
        name: true,
        salePrice: true,
        originalPrice: true,
        discountPercent: true,
        onSale: true,
        saleStartDate: true,
        saleEndDate: true,
      },
    })

    return {
      id: product.id,
      name: product.name,
      salePrice: Number(product.salePrice ?? 0),
      originalPrice: product.originalPrice == null ? null : Number(product.originalPrice),
      discountPercent: product.discountPercent ?? null,
      onSale: product.onSale ?? false,
      saleStartDate: product.saleStartDate?.toISOString() ?? null,
      saleEndDate: product.saleEndDate?.toISOString() ?? null,
    }
  }
}
