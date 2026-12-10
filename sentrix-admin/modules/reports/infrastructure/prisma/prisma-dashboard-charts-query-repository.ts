import type { PrismaClient } from "@prisma/client";
import { resolveDashboardChartsStartDate } from "../../domain/dashboard-charts";
import { allocateSalePayments } from "@/modules/cash/domain/cash-income";
import type { DashboardChartsQueryRepository } from "../../application/ports/dashboard-charts-query-repository";

export class PrismaDashboardChartsQueryRepository implements DashboardChartsQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getCharts(input: { period: "7days" | "30days" | "90days" | "year" }) {
    const startDate = resolveDashboardChartsStartDate(input.period);

    const sales = await this.prisma.sale.findMany({
      where: {
        date: {
          gte: startDate,
        },
        status: "completada",
      },
      select: {
        date: true,
        total: true,
        paymentMethod: true,
        payments: true,
      },
      orderBy: {
        date: "asc",
      },
    });

    const salesByDay = sales.reduce<Record<string, number>>((acc, sale) => {
      const dateKey = sale.date.toISOString().split("T")[0];
      acc[dateKey] = (acc[dateKey] || 0) + Number(sale.total);
      return acc;
    }, {});

    const saleItems = await this.prisma.saleItem.findMany({
      where: {
        sale: {
          date: {
            gte: startDate,
          },
          status: "completada",
        },
      },
      select: {
        productId: true,
        productCatalogId: true,
        quantity: true,
        subtotal: true,
        productName: true,
        product: {
          select: {
            name: true,
            category: true,
          },
        },
        productCatalog: {
          select: {
            name: true,
            category: true,
          },
        },
      },
    });

    const productSales = saleItems.reduce<
      Record<string, { name: string; quantity: number; total: number }>
    >((acc, item) => {
      const productKey = item.productCatalogId || item.productId;
      if (!acc[productKey]) {
        acc[productKey] = {
          // El nombre congelado gana: renombrar el producto no debe reescribir
          // como aparecen las ventas ya realizadas en el dashboard.
          name:
            item.productName || item.productCatalog?.name || item.product.name,
          quantity: 0,
          total: 0,
        };
      }

      acc[productKey].quantity += item.quantity;
      acc[productKey].total += Number(item.subtotal);
      return acc;
    }, {});

    const categorySales = saleItems.reduce<Record<string, number>>(
      (acc, item) => {
        const categoryName =
          item.productCatalog?.category?.name ||
          item.product.category?.name ||
          "Sin categoría";

        acc[categoryName] = (acc[categoryName] || 0) + Number(item.subtotal);
        return acc;
      },
      {},
    );

    // Contar transacciones y sumar montos por método, repartiendo los pagos
    // divididos: una venta pagada en efectivo + QR cuenta una transacción en
    // cada método con SU monto (en vez de caer completa en un bucket "mixto").
    const paymentMethods = sales.reduce<
      Record<string, { count: number; total: number }>
    >((acc, sale) => {
      const allocation = allocateSalePayments({
        paymentMethod: sale.paymentMethod,
        payments:
          (sale.payments as { method: string; amount: number }[] | null) ??
          undefined,
        total: Number(sale.total),
      });
      for (const [method, amount] of Object.entries(allocation)) {
        const current = acc[method] || { count: 0, total: 0 };
        acc[method] = {
          count: current.count + 1,
          total: current.total + amount,
        };
      }
      return acc;
    }, {});

    return {
      salesByDay: Object.entries(salesByDay).map(([date, total]) => ({
        date,
        total,
      })),
      topProducts: Object.values(productSales)
        .sort((a, b) => b.total - a.total)
        .slice(0, 10),
      salesByCategory: Object.entries(categorySales).map(
        ([category, total]) => ({
          category,
          total,
        }),
      ),
      paymentMethods: Object.entries(paymentMethods).map(([method, data]) => ({
        method,
        count: data.count,
        total: data.total,
      })),
    };
  }
}
