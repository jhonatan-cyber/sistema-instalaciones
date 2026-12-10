import type { PrismaClient } from "@prisma/client"
import {
  startOfDayBolivia,
  endOfDayBolivia,
} from "@/lib/server/date-utils"
import {
  getInventorySummaryByCatalog,
  getNormalizedInventoryEntries,
} from "@/modules/products-catalog/infrastructure/prisma/inventory-metrics"
import type { AdaptiveDashboardQueryRepository } from "../../application/ports/adaptive-dashboard-query-repository"

export class PrismaAdaptiveDashboardQueryRepository
  implements AdaptiveDashboardQueryRepository
{
  constructor(private readonly prisma: PrismaClient) {}

  async getStats(input: { modules: string[]; userId?: string | null }) {
    const stats: Record<string, unknown> = {}

    const now = new Date()
    const boliviaDateStr = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/La_Paz' }).format(now)
    const today = startOfDayBolivia(boliviaDateStr)

    const [y, m] = boliviaDateStr.split('-').map(Number)
    const monthStart = startOfDayBolivia(`${y}-${String(m).padStart(2, '0')}-01`)
    const lastDayOfMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
    const monthEnd = endOfDayBolivia(`${y}-${String(m).padStart(2, '0')}-${String(lastDayOfMonth).padStart(2, '0')}`)

    // Previous month boundaries for comparison
    const prevMonth = m === 1 ? 12 : m - 1
    const prevYear = m === 1 ? y - 1 : y
    const prevMonthStart = startOfDayBolivia(`${prevYear}-${String(prevMonth).padStart(2, '0')}-01`)
    const prevLastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate()
    const prevMonthEnd = endOfDayBolivia(`${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(prevLastDay).padStart(2, '0')}`)

    let isAdmin = false
    let userBranchId: string | null = null

    if (input.userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: input.userId },
        include: { role: true },
      })
      isAdmin =
        user?.role?.name?.toLowerCase() === "admin" ||
        user?.role?.name?.toLowerCase() === "administrador"
      userBranchId = user?.branchId || null
    }

    for (const moduleKey of input.modules) {
      try {
        switch (moduleKey) {
          case "sales": {
            const salesWhere: {
              status: { not: "cancelada" }
              sellerUserId?: string
            } = { status: { not: "cancelada" } }

            if (!isAdmin && input.userId) {
              salesWhere.sellerUserId = input.userId
            }

            const [todaySales, monthSales, prevMonthSales] = await Promise.all([
              this.prisma.sale.aggregate({
                where: {
                  ...salesWhere,
                  date: { gte: today },
                },
                _sum: { total: true },
                _count: true,
              }),
              this.prisma.sale.aggregate({
                where: {
                  ...salesWhere,
                  date: { gte: monthStart, lte: monthEnd },
                },
                _sum: { total: true },
                _count: true,
              }),
              this.prisma.sale.aggregate({
                where: {
                  ...salesWhere,
                  date: { gte: prevMonthStart, lte: prevMonthEnd },
                },
                _sum: { total: true },
                _count: true,
              }),
            ])

            stats.sales = {
              todayTotal: todaySales._sum.total || 0,
              todayCount: todaySales._count || 0,
              monthTotal: monthSales._sum.total || 0,
              monthCount: monthSales._count || 0,
              previousMonthTotal: Number(prevMonthSales._sum.total || 0),
              previousMonthCount: prevMonthSales._count || 0,
            }
            break
          }

          case "inventory": {
            const inventoryEntries = await getNormalizedInventoryEntries(
              {
                branchId: !isAdmin && userBranchId ? userBranchId : null,
              },
              this.prisma,
            )
            const inventorySummary = getInventorySummaryByCatalog(inventoryEntries)
            const categories = await this.prisma.category.count({
              where: { active: true },
            })

            const totalValue = inventorySummary.products.reduce((sum, product) => {
              return sum + product.stock * product.salePrice
            }, 0)

            stats.inventory = {
              totalProducts: inventorySummary.totalProducts || 0,
              lowStockCount: inventorySummary.lowStockCount || 0,
              totalValue,
              categories: categories || 0,
            }
            break
          }

          case "expenses": {
            const expenseWhere: {
              responsibleUserId?: string
            } = {}

            if (!isAdmin && input.userId) {
              expenseWhere.responsibleUserId = input.userId
            }

            const [todayExpenses, monthExpenses, prevMonthExpenses, expenseCategories] = await Promise.all([
              this.prisma.expense.aggregate({
                where: {
                  ...expenseWhere,
                  date: { gte: today },
                },
                _sum: { amount: true },
                _count: true,
              }),
              this.prisma.expense.aggregate({
                where: {
                  ...expenseWhere,
                  date: { gte: monthStart, lte: monthEnd },
                },
                _sum: { amount: true },
                _count: true,
              }),
              this.prisma.expense.aggregate({
                where: {
                  ...expenseWhere,
                  date: { gte: prevMonthStart, lte: prevMonthEnd },
                },
                _sum: { amount: true },
                _count: true,
              }),
              this.prisma.expense.groupBy({
                by: ["category"],
                where: {
                  ...expenseWhere,
                  date: { gte: monthStart, lte: monthEnd },
                },
              }),
            ])

            stats.expenses = {
              todayTotal: todayExpenses._sum.amount || 0,
              monthTotal: monthExpenses._sum.amount || 0,
              monthCount: monthExpenses._count || 0,
              categories: expenseCategories.length || 0,
              previousMonthTotal: Number(prevMonthExpenses._sum.amount || 0),
            }
            break
          }

          case "attendance": {
            const attendanceWhere: {
              userId?: string
            } = {}

            if (!isAdmin && input.userId) {
              attendanceWhere.userId = input.userId
            }

            const [todayAttendance, totalTargetUsers, monthHours] = await Promise.all([
              this.prisma.attendance.aggregate({
                where: {
                  ...attendanceWhere,
                  date: { gte: today },
                  status: "present",
                },
                _count: true,
              }),
              isAdmin
                ? this.prisma.user.count({ where: { status: "active" } })
                : Promise.resolve(1),
              this.prisma.attendance.aggregate({
                where: {
                  ...attendanceWhere,
                  date: { gte: monthStart, lte: monthEnd },
                },
                _sum: { hoursWorked: true },
              }),
            ])

            stats.attendance = {
              todayPresent: todayAttendance._count || 0,
              todayTotal: totalTargetUsers || 0,
              monthHours: monthHours._sum.hoursWorked || 0,
              activeEmployees: isAdmin ? totalTargetUsers : 1,
            }
            break
          }

          case "commissions": {
            const commissionWhere: {
              userId?: string
            } = {}

            if (!isAdmin && input.userId) {
              commissionWhere.userId = input.userId
            }

            const [pendingCommissions, monthPaidCommissions] = await Promise.all([
              this.prisma.commission.aggregate({
                where: { ...commissionWhere, status: "pending" },
                _sum: { amount: true },
                _count: true,
              }),
              this.prisma.commission.aggregate({
                where: {
                  ...commissionWhere,
                  status: "paid",
                  date: { gte: monthStart, lte: monthEnd },
                },
                _sum: { amount: true },
                _count: true,
              }),
            ])

            stats.commissions = {
              pendingTotal: pendingCommissions._sum.amount || 0,
              pendingCount: pendingCommissions._count || 0,
              monthPaid: monthPaidCommissions._sum?.amount || 0,
              monthCount: monthPaidCommissions._count || 0,
            }
            break
          }

          case "installations": {
            let installationWhere: object = {}
            if (!isAdmin && input.userId) {
              installationWhere = {
                installers: {
                  some: {
                    installerId: input.userId,
                  },
                },
              }
            }

            const [
              pendingInstallations,
              todayInstallations,
              monthCompleted,
              myPendingInstallations,
            ] = await Promise.all([
              this.prisma.installation.count({
                where: {
                  ...installationWhere,
                  status: "pendiente",
                },
              }),
              this.prisma.installation.count({
                where: {
                  ...installationWhere,
                  scheduledAt: {
                    gte: today,
                    lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
                  },
                },
              }),
              this.prisma.installation.count({
                where: {
                  ...installationWhere,
                  status: "completada",
                  completedAt: { gte: monthStart, lte: monthEnd },
                },
              }),
              !isAdmin && input.userId
                ? this.prisma.installation.count({
                    where: {
                      installers: {
                        some: {
                          installerId: input.userId,
                        },
                      },
                      status: "pendiente",
                    },
                  })
                : Promise.resolve(0),
            ])

            stats.installations = {
              pendingCount: pendingInstallations || 0,
              todayScheduled: todayInstallations || 0,
              monthCompleted: monthCompleted || 0,
              avgDuration: 2.5,
              myPendingCount: myPendingInstallations || 0,
            }
            break
          }

          case "quotations": {
            const quotationWhere: {
              sellerUserId?: string
            } = {}

            if (!isAdmin && input.userId) {
              quotationWhere.sellerUserId = input.userId
            }

            const [activeQuotations, expiring, monthConverted] = await Promise.all([
              this.prisma.quotation.count({
                where: { ...quotationWhere, status: "activa" },
              }),
              this.prisma.quotation.count({
                where: {
                  ...quotationWhere,
                  status: "activa",
                  validUntil: {
                    gte: today,
                    lte: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000),
                  },
                },
              }),
              this.prisma.quotation.count({
                where: {
                  ...quotationWhere,
                  status: "convertida",
                  date: { gte: monthStart, lte: monthEnd },
                },
              }),
            ])

            const totalQuotations = await this.prisma.quotation.count({
              where: {
                ...quotationWhere,
                createdAt: { gte: monthStart, lte: monthEnd },
              },
            })

            stats.quotations = {
              activeCount: activeQuotations || 0,
              expiringSoon: expiring || 0,
              monthConverted: monthConverted || 0,
              conversionRate:
                totalQuotations > 0
                  ? ((monthConverted || 0) / totalQuotations) * 100
                  : 0,
            }
            break
          }

          case "cash": {
            const cashWhere: {
              userId?: string
            } = {}

            if (!isAdmin && input.userId) {
              cashWhere.userId = input.userId
            }

            // Contar cajas abiertas
            const openBoxes = await this.prisma.cashRecord.count({
              where: { ...cashWhere, status: "open" },
            })

            // Obtener IDs de cajas abiertas de hoy
            const todayOpenRecords = await this.prisma.cashRecord.findMany({
              where: {
                ...cashWhere,
                date: { gte: today },
                status: "open",
              },
              select: { id: true },
            })
            const todayOpenIds = todayOpenRecords.map((r) => r.id)

            // Usar CashMovement como fuente de verdad para ingresos y egresos
            const movementWhere: {
              cashRecordId?: { in: string[] }
              status: string
              userId?: string
            } = {
              status: "posted",
            }

            if (todayOpenIds.length > 0) {
              movementWhere.cashRecordId = { in: todayOpenIds }
            } else {
              // Sin cajas abiertas hoy, force empty result
              movementWhere.cashRecordId = { in: [] }
            }

            const [todayIncomes, todayOutgoing] = await Promise.all([
              this.prisma.cashMovement.aggregate({
                where: { ...movementWhere, direction: "IN" },
                _sum: { amount: true },
              }),
              this.prisma.cashMovement.aggregate({
                where: { ...movementWhere, direction: "OUT" },
                _sum: { amount: true },
              }),
            ])

            const income = Number(todayIncomes._sum.amount || 0)
            const expenses = Number(todayOutgoing._sum.amount || 0)

            stats.cash = {
              openBoxes: openBoxes || 0,
              todayIncome: income,
              todayExpenses: expenses,
              balance: income - expenses,
            }
            break
          }

          case "clients": {
            const clientWhere = { active: true }

            const [totalClients, newClients, topSpenders] = await Promise.all([
              this.prisma.client.count({
                where: clientWhere,
              }),
              this.prisma.client.count({
                where: {
                  ...clientWhere,
                  createdAt: { gte: monthStart, lte: monthEnd },
                },
              }),
              this.prisma.client.count({
                where: {
                  ...clientWhere,
                  totalPurchases: { gt: 1000 },
                },
              }),
            ])

            const avgPurchase = await this.prisma.client.aggregate({
              where: clientWhere,
              _avg: { totalPurchases: true },
            })

            stats.clients = {
              totalActive: totalClients || 0,
              newThisMonth: newClients || 0,
              topSpenders: topSpenders || 0,
              avgPurchase: avgPurchase._avg.totalPurchases || 0,
            }
            break
          }

          case "suppliers": {
            const [totalSuppliers, monthPurchases, pendingOrders] = await Promise.all([
              this.prisma.supplier.count({
                where: { active: true },
              }),
              this.prisma.purchase.count({
                where: {
                  date: { gte: monthStart, lte: monthEnd },
                },
              }),
              this.prisma.purchase.count({
                where: { status: "pendiente" },
              }),
            ])

            stats.suppliers = {
              totalActive: totalSuppliers || 0,
              monthPurchases: monthPurchases || 0,
              pendingOrders: pendingOrders || 0,
              topSuppliers: Math.min(totalSuppliers || 0, 5),
            }
            break
          }

          case "vehiculos": {
            let vehicleWhere: Record<string, unknown> = { activo: true }
            if (!isAdmin && input.userId) {
              vehicleWhere = {
                ...vehicleWhere,
                operators: {
                  some: { id: input.userId },
                },
              }
            }

            const [totalVehicles, vehiclesWithProducts, totalVehicleProducts] = await Promise.all([
              this.prisma.vehiculo.count({
                where: vehicleWhere,
              }),
              this.prisma.vehiculo.count({
                where: {
                  ...vehicleWhere,
                  products: {
                    some: {
                      stock: { gt: 0 },
                    },
                  },
                },
              }),
              this.prisma.vehicleProduct.aggregate({
                where: {
                  vehicle: vehicleWhere,
                  stock: { gt: 0 },
                },
                _sum: { stock: true },
              }),
            ])

            stats.vehiculos = {
              totalActive: totalVehicles || 0,
              withProducts: vehiclesWithProducts || 0,
              totalProducts: totalVehicleProducts._sum.stock || 0,
              myVehicles: !isAdmin && input.userId ? totalVehicles : undefined,
            }
            break
          }
        }
      } catch {
        continue
      }
    }

    return stats
  }
}
