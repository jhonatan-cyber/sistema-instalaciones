/**
 * Inventory Metrics Repository - Infrastructure layer
 * Migrated from lib/products/inventory-metrics.ts
 */

import type { PrismaClient } from "@prisma/client"
import { prisma } from "@/lib/prisma"

type InventoryEntry = {
  id: string
  stock: number
  status: string
  branchId: string | null
  branch: {
    id: string
    name: string
  } | null
  productCatalog: {
    id: string
    code: string | null
    name: string
    categoryId: string
    purchasePrice: number
    salePrice: number
    minimumStock: number
    unit: string
    active: boolean
    category: {
      id: string
      name: string
    }
  }
}

// El cliente Prisma se inyecta para poder apuntar a una base aislada en los
// tests de integración; por defecto usa el singleton global (@/lib/prisma).
export async function getNormalizedInventoryEntries(
  filters: {
    branchId?: string | null
    categoryId?: string | null
    subcategoryId?: string | null
    supplierId?: string | null
    brandId?: string | null
    search?: string | null
    includeInactive?: boolean
  },
  prismaClient: PrismaClient = prisma,
) {
  const branchId = filters.branchId && filters.branchId !== "all" ? filters.branchId : null
  const categoryId = filters.categoryId && filters.categoryId !== "all" ? filters.categoryId : null
  const subcategoryId = filters.subcategoryId && filters.subcategoryId !== "all" ? filters.subcategoryId : null
  const supplierId = filters.supplierId && filters.supplierId !== "all" ? filters.supplierId : null
  const brandId = filters.brandId && filters.brandId !== "all" ? filters.brandId : null
  const search = filters.search?.trim() || null

  return prismaClient.productBranchInventory
    .findMany({
      where: {
        ...(filters.includeInactive ? {} : { status: "active" }),
        ...(branchId ? { branchId } : {}),
        productCatalog: {
          ...(filters.includeInactive ? {} : { active: true }),
          ...(categoryId ? { categoryId } : {}),
          ...(subcategoryId ? { subcategoryId } : {}),
          ...(supplierId ? { supplierId } : {}),
          ...(brandId ? { brandId } : {}),
          ...(search
            ? {
                OR: [
                  { name: { contains: search, mode: "insensitive" as const } },
                  { code: { contains: search, mode: "insensitive" as const } },
                ],
              }
            : {}),
        },
      },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
        productCatalog: {
          include: {
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: [
        { productCatalog: { name: "asc" } },
        { branch: { name: "asc" } },
      ],
    })
    .then((rows) =>
      rows.map((row) => ({
        id: row.id,
        stock: row.stock,
        status: row.status,
        branchId: row.branchId,
        branch: row.branch,
        productCatalog: {
          id: row.productCatalog.id,
          code: row.productCatalog.code,
          name: row.productCatalog.name,
          categoryId: row.productCatalog.categoryId,
          purchasePrice: Number(row.productCatalog.purchasePrice),
          salePrice: Number(row.productCatalog.salePrice),
          minimumStock: row.productCatalog.minimumStock,
          unit: row.productCatalog.unit,
          active: row.productCatalog.active,
          category: row.productCatalog.category,
        },
      })),
    )
}

export function groupInventoryEntriesByCatalog(entries: InventoryEntry[]) {
  const grouped = new Map<
    string,
    {
      productCatalogId: string
      code: string | null
      name: string
      categoryId: string
      categoryName: string
      purchasePrice: number
      salePrice: number
      minimumStock: number
      unit: string
      stock: number
      branches: string[]
      active: boolean
    }
  >()

  for (const entry of entries) {
    const key = entry.productCatalog.id
    const current = grouped.get(key)

    if (current) {
      current.stock += entry.stock
      current.active ||= entry.status === "active" && entry.productCatalog.active
      if (entry.branch?.name) {
        current.branches.push(entry.branch.name)
      }
      continue
    }

    grouped.set(key, {
      productCatalogId: entry.productCatalog.id,
      code: entry.productCatalog.code ?? null,
      name: entry.productCatalog.name,
      categoryId: entry.productCatalog.categoryId,
      categoryName: entry.productCatalog.category.name,
      purchasePrice: entry.productCatalog.purchasePrice,
      salePrice: entry.productCatalog.salePrice,
      minimumStock: entry.productCatalog.minimumStock,
      unit: entry.productCatalog.unit,
      stock: entry.stock,
      branches: entry.branch?.name ? [entry.branch.name] : [],
      active: entry.status === "active" && entry.productCatalog.active,
    })
  }

  return Array.from(grouped.values())
}

export function getInventorySummaryByCatalog(entries: InventoryEntry[]) {
  const products = groupInventoryEntriesByCatalog(entries)
  const totalInvestment = products.reduce((sum, product) => {
    return sum + product.stock * product.purchasePrice
  }, 0)
  const lowStockProducts = products.filter((product) => {
    return product.minimumStock > 0 && product.stock <= product.minimumStock
  })
  const outOfStockProducts = products.filter((product) => product.stock === 0)

  return {
    products,
    totalProducts: products.length,
    totalInvestment,
    lowStockProducts,
    lowStockCount: lowStockProducts.length,
    outOfStockProducts,
    outOfStockCount: outOfStockProducts.length,
  }
}

export function getInventorySummaryByEntry(entries: InventoryEntry[]) {
  const totalValue = entries.reduce((sum, entry) => {
    return sum + entry.stock * entry.productCatalog.purchasePrice
  }, 0)
  const totalSaleValue = entries.reduce((sum, entry) => {
    return sum + entry.stock * entry.productCatalog.salePrice
  }, 0)
  const potentialProfit = totalSaleValue - totalValue
  const lowStockEntries = entries.filter((entry) => {
    return (
      entry.productCatalog.minimumStock > 0 &&
      entry.stock > 0 &&
      entry.stock <= entry.productCatalog.minimumStock
    )
  })
  const outOfStockEntries = entries.filter((entry) => entry.stock === 0)

  return {
    totalProducts: entries.length,
    totalValue,
    totalSaleValue,
    potentialProfit,
    lowStockCount: lowStockEntries.length,
    outOfStockCount: outOfStockEntries.length,
    lowStockEntries,
    outOfStockEntries,
  }
}
