import type { PrismaClient } from "@prisma/client"

function getBusinessStatus(order: { status: string; paymentStatus: string }) {
  if (order.paymentStatus === "cancelled" || order.status === "cancelled") return "cancelled"
  if (order.paymentStatus === "paid" || order.status === "confirmed") return "completed"
  return "pending"
}

function getPickupBranchId(notes?: string | null) {
  if (!notes) return null
  const match = notes.match(/\[pickup_branch_id:([^\]]+)\]/i)
  return match?.[1]?.trim() || null
}

function formatDayKey(date: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date)
}

export class PrismaReportsWebSalesQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getReport(start: Date, end: Date, branchId: string | null) {
    const orders = await this.prisma.storeOrder.findMany({
      where: {
        source: "storefront",
        createdAt: {
          gte: start,
          lte: end,
        },
      },
      include: {
        items: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    const filteredOrders =
      branchId && branchId !== "all"
        ? orders.filter((order) => getPickupBranchId(order.notes) === branchId)
        : orders

    const completedOrders = filteredOrders.filter((order) => getBusinessStatus(order) === "completed")
    const pendingOrders = filteredOrders.filter((order) => getBusinessStatus(order) === "pending")
    const cancelledOrders = filteredOrders.filter((order) => getBusinessStatus(order) === "cancelled")

    const totalSales = completedOrders.reduce((sum, order) => sum + Number(order.total), 0)
    const totalOrders = filteredOrders.length
    const averageTicket = completedOrders.length > 0 ? totalSales / completedOrders.length : 0
    const cancellationRate = totalOrders > 0 ? (cancelledOrders.length / totalOrders) * 100 : 0
    const itemsSold = completedOrders.reduce(
      (sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0,
    )

    const salesByDayMap = new Map<string, { date: string; total: number; orders: number }>()
    for (const order of completedOrders) {
      const key = formatDayKey(order.createdAt)
      const current = salesByDayMap.get(key) ?? { date: key, total: 0, orders: 0 }
      current.total += Number(order.total)
      current.orders += 1
      salesByDayMap.set(key, current)
    }

    const paymentMethodMap = new Map<string, { method: string; total: number; count: number }>()
    for (const order of completedOrders) {
      const method = order.paymentMethod || "sin_definir"
      const current = paymentMethodMap.get(method) ?? { method, total: 0, count: 0 }
      current.total += Number(order.total)
      current.count += 1
      paymentMethodMap.set(method, current)
    }

    const deliveryMethodMap = new Map<string, { method: string; count: number }>()
    for (const order of filteredOrders) {
      const method = order.deliveryMethod === "pickup" ? "Recojo" : "Envío"
      const current = deliveryMethodMap.get(method) ?? { method, count: 0 }
      current.count += 1
      deliveryMethodMap.set(method, current)
    }

    const productMap = new Map<string, { name: string; quantity: number; total: number }>()
    for (const order of completedOrders) {
      for (const item of order.items) {
        const current = productMap.get(item.productName) ?? {
          name: item.productName,
          quantity: 0,
          total: 0,
        }
        current.quantity += item.quantity
        current.total += Number(item.subtotal)
        productMap.set(item.productName, current)
      }
    }

    return {
      totalSales: Number(totalSales.toFixed(2)),
      totalOrders,
      completedOrders: completedOrders.length,
      pendingOrders: pendingOrders.length,
      cancelledOrders: cancelledOrders.length,
      averageTicket: Number(averageTicket.toFixed(2)),
      cancellationRate: Number(cancellationRate.toFixed(1)),
      itemsSold,
      salesByDay: Array.from(salesByDayMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
      ordersByStatus: [
        { status: "Pendientes", value: pendingOrders.length },
        { status: "Completados", value: completedOrders.length },
        { status: "Cancelados", value: cancelledOrders.length },
      ],
      salesByPaymentMethod: Array.from(paymentMethodMap.values()).map((entry) => ({
        ...entry,
        percentage: totalSales > 0 ? Number(((entry.total / totalSales) * 100).toFixed(1)) : 0,
      })),
      ordersByDeliveryMethod: Array.from(deliveryMethodMap.values()),
      topProducts: Array.from(productMap.values())
        .sort((a, b) => b.total - a.total)
        .slice(0, 10),
      ordersList: filteredOrders.map((order) => ({
        id: order.id,
        code: order.code,
        customerName: order.customerName,
        createdAt: order.createdAt.toISOString(),
        total: Number(order.total),
        businessStatus: getBusinessStatus(order),
        paymentMethod: order.paymentMethod,
        deliveryMethod: order.deliveryMethod,
        itemsCount: order.items.length,
      })),
    }
  }
}