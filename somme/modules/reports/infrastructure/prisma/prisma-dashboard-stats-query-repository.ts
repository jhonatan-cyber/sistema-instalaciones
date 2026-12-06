import type { PrismaClient } from "@prisma/client"
import { todayBoliviaRange } from "@/lib/server/date-utils"
import {
  getInventorySummaryByCatalog,
  getNormalizedInventoryEntries,
} from "@/modules/products-catalog/infrastructure/prisma/inventory-metrics"
import type { DashboardStatsQueryRepository } from "../../application/ports/dashboard-stats-query-repository"

export class PrismaDashboardStatsQueryRepository implements DashboardStatsQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getStats(branchId?: string) {
    const today = todayBoliviaRange().gte
    const branchFilter = branchId ? { branchId } : {}

    const [
      todaySalesSummary,
      todaySalesByBranch,
      inventoryEntries,
      pendingCommissionsSummary,
      recentSales,
      orphanBrandProducts,
      recentTransfers,
      vehiclesWithStock,
      openCashRecords,
      overdueInstallations,
      pendingPurchases,
    ] = await Promise.all([
      this.prisma.sale.aggregate({
        where: {
          date: {
            gte: today,
          },
          status: "completada",
          ...branchFilter,
        },
        _sum: {
          total: true,
        },
        _count: true,
      }),
      this.prisma.sale.groupBy({
        by: ["branchId"],
        where: {
          date: {
            gte: today,
          },
          status: "completada",
          ...branchFilter,
        },
        _sum: {
          total: true,
        },
        _count: true,
      }),
      getNormalizedInventoryEntries(branchFilter, this.prisma),
      this.prisma.commission.aggregate({
        where: {
          status: "pendiente",
          ...(branchId ? { sale: { is: { branchId } } } : {}),
        },
        _sum: {
          amount: true,
        },
        _count: true,
      }),
      this.prisma.sale.findMany({
        where: branchFilter,
        select: {
          id: true,
          date: true,
          clientId: true,
          clientName: true,
          sellerUserId: true,
          subtotal: true,
          tax: true,
          discount: true,
          total: true,
          paymentMethod: true,
          payments: true,
          status: true,
          createdAt: true,
          client: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          seller: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      }),
      this.prisma.product.count({
        where: {
          active: true,
          ...branchFilter,
          OR: [{ brandId: null, brandText: null }, { brandId: null, brandText: "" }],
        },
      }),
      this.prisma.stockTransfer.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7),
          },
          ...(branchId
            ? { OR: [{ fromBranchId: branchId }, { toBranchId: branchId }] }
            : {}),
        },
      }),
      this.prisma.vehicleProduct.count({
        where: {
          stock: {
            gt: 0,
          },
          ...(branchId ? { product: { is: { branchId } } } : {}),
        },
      }),
      // Cash registers open more than 8 hours
      this.prisma.cashRecord.findMany({
        where: {
          status: "open",
          closedAt: null,
          ...branchFilter,
        },
        select: {
          id: true,
          branchId: true,
          date: true,
          branch: { select: { name: true } },
          user: { select: { firstName: true, lastName: true } },
        },
      }),
      // Installations overdue (past scheduled date, not completed)
      this.prisma.installation.findMany({
        where: {
          scheduledAt: { lt: new Date() },
          status: { in: ["pendiente", "en_progreso"] },
          ...(branchId ? { sale: { is: { branchId } } } : {}),
        },
        select: {
          id: true,
          clientName: true,
          scheduledAt: true,
          status: true,
          serviceType: true,
        },
        orderBy: { scheduledAt: "asc" },
        take: 10,
      }),
      // Purchases in draft status pending reception
      this.prisma.purchase.aggregate({
        where: {
          status: { in: ["borrador", "parcial"] },
          ...branchFilter,
        },
        _sum: { total: true },
        _count: true,
      }),
    ])

    const branchIds = todaySalesByBranch
      .map((entry) => entry.branchId)
      .filter((id): id is string => Boolean(id))
    const branches =
      branchIds.length > 0
        ? await this.prisma.branch.findMany({
            where: { id: { in: branchIds } },
            select: { id: true, name: true },
          })
        : []
    const branchNameById = new Map(branches.map((branch) => [branch.id, branch.name]))
    const salesByBranch = todaySalesByBranch
      .map((entry) => ({
        branch: entry.branchId ? branchNameById.get(entry.branchId) || "Sin sucursal" : "Sin sucursal",
        total: Number(entry._sum.total || 0),
        count: entry._count || 0,
      }))
      .sort((left, right) => right.total - left.total)

    const inventorySummary = getInventorySummaryByCatalog(inventoryEntries)
    const lowStockProducts = inventorySummary.lowStockProducts
      .slice()
      .sort((left, right) => left.stock - right.stock)
      .slice(0, 10)

    const operationalAlerts: Awaited<
      ReturnType<DashboardStatsQueryRepository["getStats"]>
    >["operationalAlerts"] = [
      {
        id: "critical-stock",
        severity: "high",
        title: "Productos con stock comprometido",
        description: `${inventorySummary.lowStockCount} productos requieren reabastecimiento.`,
        href: "/inventory",
        metric: inventorySummary.lowStockCount,
      },
      {
        id: "missing-brand",
        severity: orphanBrandProducts > 0 ? "medium" : "info",
        title: "Productos sin marca estructurada",
        description:
          orphanBrandProducts > 0
            ? `${orphanBrandProducts} productos activos siguen sin marca vinculada.`
            : "Todos los productos activos tienen una marca vinculada.",
        href: "/inventory",
        metric: orphanBrandProducts,
      },
      {
        id: "recent-transfers",
        severity: recentTransfers > 0 ? "info" : "medium",
        title: "Actividad logistica reciente",
        description:
          recentTransfers > 0
            ? `${recentTransfers} transferencias se registraron en los ultimos 7 dias.`
            : "No hubo transferencias en los ultimos 7 dias.",
        href: "/inventory/transfers",
        metric: recentTransfers,
      },
      {
        id: "vehicle-stock",
        severity: "info",
        title: "Stock movilizado en vehiculos",
        description: `${vehiclesWithStock} asignaciones activas tienen stock cargado en vehiculos.`,
        href: "/products-vehicles",
        metric: vehiclesWithStock,
      },
      // Cash register alerts
      ...(openCashRecords.length > 0
        ? openCashRecords
            .filter((cr) => {
              const hoursOpen = (Date.now() - new Date(cr.date).getTime()) / (1000 * 60 * 60)
              return hoursOpen > 8
            })
            .map((cr) => ({
              id: `cash-open-${cr.id}`,
              severity: "medium" as const,
              title: `Caja abierta: ${cr.branch?.name || "Sin sucursal"}`,
              description: `${cr.user.firstName} ${cr.user.lastName} tiene la caja abierta por más de ${Math.floor((Date.now() - new Date(cr.date).getTime()) / (1000 * 60 * 60))}h.`,
              href: "/cash",
              metric: Math.floor((Date.now() - new Date(cr.date).getTime()) / (1000 * 60 * 60)),
            }))
        : []),
      // Overdue installations
      ...(overdueInstallations.length > 0
        ? [
            {
              id: "overdue-installations",
              severity: "high" as const,
              title: "Instalaciones vencidas",
              description: `${overdueInstallations.length} instalación${overdueInstallations.length > 1 ? "es" : ""} programada${overdueInstallations.length > 1 ? "s" : ""} sin completar.`,
              href: "/installations",
              metric: overdueInstallations.length,
            },
          ]
        : []),
      // Pending purchases
      ...(pendingPurchases._count > 0
        ? [
            {
              id: "pending-purchases",
              severity: "medium" as const,
              title: "Compras pendientes de recepción",
              description: `${pendingPurchases._count} compra${pendingPurchases._count > 1 ? "s" : ""} en borrador/parcial — total ${new Intl.NumberFormat("es-BO", { style: "currency", currency: "BOB" }).format(Number(pendingPurchases._sum.total || 0))}.`,
              href: "/purchases",
              metric: pendingPurchases._count,
            },
          ]
        : []),
    ]

    return {
      todaySalesTotal: Number(todaySalesSummary._sum.total || 0),
      todaySalesCount: todaySalesSummary._count || 0,
      salesByBranch,
      totalProducts: inventorySummary.totalProducts,
      lowStockCount: inventorySummary.lowStockCount,
      pendingCommissionsTotal: Number(pendingCommissionsSummary._sum.amount || 0),
      pendingCommissionsCount: pendingCommissionsSummary._count || 0,
      recentSales: recentSales.map((sale) => ({
        id: sale.id,
        date: sale.date.toISOString(),
        clientId: sale.clientId,
        clientName: sale.client
          ? `${sale.client.firstName} ${sale.client.lastName}`
          : sale.clientName || "Cliente no encontrado",
        sellerUserId: sale.sellerUserId,
        sellerName: sale.seller
          ? `${sale.seller.firstName} ${sale.seller.lastName}`
          : "Vendedor no encontrado",
        subtotal: Number(sale.subtotal),
        tax: Number(sale.tax),
        discount: Number(sale.discount),
        total: Number(sale.total),
        paymentMethod: sale.paymentMethod,
        payments: (sale.payments as { method: string; amount: number }[] | null) ?? undefined,
        status: sale.status,
        createdAt: sale.createdAt.toISOString(),
      })),
      lowStockProducts: lowStockProducts.map((product) => ({
        id: product.productCatalogId,
        code: product.code || "-",
        name: product.name,
        category: product.categoryName || "Sin categoria",
        categoryId: product.categoryId || null,
        purchasePrice: product.purchasePrice,
        salePrice: product.salePrice,
        stock: product.stock,
        minimumStock: product.minimumStock,
        unit: product.unit,
        supplierId: null,
        supplierName:
          product.branches.length > 0 ? product.branches.join(", ") : "Sin sucursal",
        createdAt: new Date().toISOString(),
      })),
      operationalAlerts,
    }
  }
}
