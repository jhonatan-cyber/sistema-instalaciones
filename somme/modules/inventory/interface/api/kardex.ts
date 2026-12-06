/**
 * Kardex API — unified inventory movement history and low stock alerts.
 */

import { PrismaKardexRepository } from "../../infrastructure/prisma/prisma-kardex-repository"
import type { KardexMovement } from "../../domain/kardex"

type KardexPrisma = ConstructorParameters<typeof PrismaKardexRepository>[0]

export function createKardexApi(prisma: KardexPrisma) {
  const kardexRepo = new PrismaKardexRepository(prisma)

  async function getKardexMovements(filters: {
  search?: string | null
  productId?: string | null
  productIds?: string[] | null
  productCatalogId?: string | null
  branchId?: string | null
  startDate?: string | null
  endDate?: string | null
  type?: string | null
  source?: string | null
  page?: number
  limit?: number
  }, additionalMovements?: KardexMovement[]) {
    return kardexRepo.getMovements({
    search: filters.search?.trim() || undefined,
    productId: filters.productId || undefined,
    productIds: filters.productIds || undefined,
    productCatalogId: filters.productCatalogId || undefined,
    branchId: filters.branchId || undefined,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
    type: (filters.type as import("../../domain/kardex").MovementType) || undefined,
    source: (filters.source as import("../../domain/kardex").MovementSource) || undefined,
    page: filters.page || 1,
    limit: filters.limit || 50,
    }, additionalMovements)
  }

  async function getKardexMovementStats(filters: {
    productId?: string | null
    productIds?: string[] | null
    productCatalogId?: string | null
    branchId?: string | null
    startDate?: string | null
    endDate?: string | null
  }) {
    return kardexRepo.getMovementStats({
      productId: filters.productId || undefined,
      productIds: filters.productIds || undefined,
      productCatalogId: filters.productCatalogId || undefined,
      branchId: filters.branchId || undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    })
  }

  async function getKardexProductSummary(filters: {
    productId?: string | null
    branchId?: string | null
  }) {
    return kardexRepo.getProductSummaries({
      productId: filters.productId || undefined,
      branchId: filters.branchId || undefined,
    })
  }

  async function getLowStockAlerts(branchId?: string | null) {
    return kardexRepo.getLowStockAlerts(branchId || undefined)
  }

  return { getKardexMovements, getKardexMovementStats, getKardexProductSummary, getLowStockAlerts }
}
