import { NextRequest, NextResponse } from "next/server";
import { isPermissionError, requirePermission } from "@/lib/api-permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const permission = await requirePermission(request, "reports", "view");
  if (isPermissionError(permission)) return permission;
  const now = new Date();
  const recentStart = new Date(now.getTime() - 7 * 86400000);
  const previousStart = new Date(now.getTime() - 14 * 86400000);
  const [recent, previous, lowStock, pendingPurchases] = await Promise.all([
    prisma.sale.aggregate({ where: { date: { gte: recentStart }, status: { not: "cancelada" } }, _sum: { total: true }, _count: true }),
    prisma.sale.aggregate({ where: { date: { gte: previousStart, lt: recentStart }, status: { not: "cancelada" } }, _sum: { total: true }, _count: true }),
    prisma.product.count({ where: { active: true, stock: { lte: 0 } } }),
    prisma.purchase.count({ where: { status: { in: ["pendiente", "parcial"] } } }),
  ]);
  const currentTotal = Number(recent._sum.total ?? 0);
  const previousTotal = Number(previous._sum.total ?? 0);
  const salesChange = previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : 0;
  const alerts = [
    ...(salesChange <= -20 ? [{ id: "sales-drop", severity: "critical", title: "Caída de ventas", message: `Las ventas bajaron ${Math.abs(salesChange).toFixed(1)}% frente a los 7 días anteriores.` }] : []),
    ...(lowStock > 0 ? [{ id: "stockout", severity: lowStock >= 10 ? "critical" : "warning", title: "Productos agotados", message: `${lowStock} productos activos no tienen stock disponible.` }] : []),
    ...(pendingPurchases > 5 ? [{ id: "purchases", severity: "warning", title: "Compras pendientes", message: `${pendingPurchases} compras requieren recepción o cierre.` }] : []),
  ];
  return NextResponse.json({ alerts, metrics: { currentTotal, previousTotal, salesChange, recentSales: recent._count } });
}
