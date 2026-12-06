import { prisma } from "@/lib/prisma"
import {
  buildAdminProductWhere,
  serializeGroupedAdminProducts,
} from "@/modules/products-catalog/infrastructure/mappers/ProductMapper"
import type {
  ProductStatsRepository,
  ProductStatsResponse,
} from "../../application/ports/product-repository"

export class ProductMetricsRepository implements ProductStatsRepository {
  async getStats(filters: Parameters<ProductStatsRepository["getStats"]>[0] = {}): Promise<ProductStatsResponse> {
    // Las estadísticas deben partir exactamente de la misma consulta y la
    // misma agrupación por catálogo/sucursal que usa el listado de Inventario.
    const where = await buildAdminProductWhere({
      ...filters,
      search: filters.search ?? undefined,
    })
    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        parent: true,
        supplier: true,
        branch: true,
        brand: true,
        createdByUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: [{ name: "asc" }, { createdAt: "asc" }],
    })
    const groupedProducts = serializeGroupedAdminProducts(products as unknown as Record<string, unknown>[])

    return {
      total: groupedProducts.length,
      active: groupedProducts.filter((product) => Boolean(product.active)).length,
      lowStock: groupedProducts.filter(
        (product) => Number(product.lowStockBranchCount ?? 0) > 0,
      ).length,
      inventoryValue: groupedProducts.reduce((sum, product) => {
        const stock = Number(product.totalStock ?? product.stock ?? 0)
        const purchasePrice = Number(product.purchasePrice ?? 0)
        return sum + stock * purchasePrice
      }, 0),
      potentialProfit: groupedProducts.reduce((sum, product) => {
        const stock = Number(product.totalStock ?? product.stock ?? 0)
        const purchasePrice = Number(product.purchasePrice ?? 0)
        const salePrice = Number(product.salePrice ?? 0)
        return sum + stock * (salePrice - purchasePrice)
      }, 0),
    }
  }
}
