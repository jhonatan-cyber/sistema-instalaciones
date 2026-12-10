"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Package, AlertTriangle, Store } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/format-utils";

export interface BranchSales {
  branch: string;
  total: number;
  count: number;
}

interface DashboardStatsProps {
  todaySalesTotal: number;
  todaySalesCount: number;
  totalProducts: number;
  lowStockCount: number;
  pendingCommissionsTotal: number;
  pendingCommissionsCount: number;
  salesByBranch?: BranchSales[];
}

export function DashboardStats({
  todaySalesTotal,
  todaySalesCount,
  totalProducts,
  lowStockCount,
  salesByBranch = [],
}: DashboardStatsProps) {
  const stats = [
    {
      title: "Ventas de Hoy",
      value: formatCurrency(todaySalesTotal),
      subtitle: `${todaySalesCount} ${todaySalesCount === 1 ? "venta" : "ventas"}`,
      icon: DollarSign,
      color: "text-primary",
      bgColor: "bg-accent",
      borderColor: "border-primary/50",
    },
    {
      title: "Productos en Inventario",
      value: formatNumber(totalProducts),
      subtitle: "productos totales",
      icon: Package,
      color: "text-chart-2",
      bgColor: "bg-chart-2/10",
      borderColor: "border-chart-2/50",
    },
    {
      title: "Stock Bajo",
      value: formatNumber(lowStockCount),
      subtitle: lowStockCount > 0 ? "requieren atención" : "todo en orden",
      icon: AlertTriangle,
      color: lowStockCount > 0 ? "text-chart-3" : "text-muted-foreground",
      bgColor: lowStockCount > 0 ? "bg-chart-3/10" : "bg-muted",
      borderColor:
        lowStockCount > 0 ? "border-chart-3/50" : "border-border",
    },
  ];

  return (
    <>
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 sm:gap-4">
      {/* Ventas y Productos siempre visibles */}
      {stats.slice(0, 2).map((stat, index) => {
        const Icon = stat.icon;
        return (
          <Card
            key={index}
            className={`hover:shadow-md transition-shadow border ${stat.borderColor} shadow-sm sm:shadow-none`}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-0 px-1 sm:px-6 pt-1 sm:pt-6">
              <CardTitle className="text-[10px] sm:text-sm font-medium leading-none text-muted-foreground uppercase tracking-tight sm:normal-case sm:tracking-normal">
                {stat.title}
              </CardTitle>
              <div
                className={`${stat.bgColor} p-0.5 sm:p-2 rounded sm:rounded-lg flex-shrink-0`}
              >
                <Icon className={`h-4 w-4 sm:h-4 sm:w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent className="px-1 sm:px-6 pb-1 sm:pb-2 pt-0">
              <div className="text-[12px] sm:text-2xl font-bold leading-none tracking-tight">
                {stat.value}
              </div>
              <p className="text-[10px] sm:text-sm text-muted-foreground mt-0 leading-none truncate mt-2">
                {stat.subtitle}
              </p>
            </CardContent>
          </Card>
        );
      })}
      {/* Stock Bajo - En móvil ocupa todo el ancho (col-span-2), en desktop una columna normal */}
      {stats[2] && (
        <Card
          className={`hover:shadow-md transition-shadow border ${stats[2].borderColor} shadow-sm sm:shadow-none col-span-2 sm:col-span-1`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-0 px-1 sm:px-6 pt-1 sm:pt-6">
            <CardTitle className="text-[10px] sm:text-sm font-medium leading-none text-muted-foreground uppercase tracking-tight sm:normal-case sm:tracking-normal">
              {stats[2].title}
            </CardTitle>
            <div
              className={`${stats[2].bgColor} p-0.5 sm:p-2 rounded sm:rounded-lg flex-shrink-0`}
            >
              <AlertTriangle
                className={`h-4 w-4 sm:h-4 sm:w-4 ${stats[2].color}`}
              />
            </div>
          </CardHeader>
          <CardContent className="px-1 sm:px-6 pb-1 sm:pb-2 pt-0">
            <div className="text-[12px] sm:text-2xl font-bold leading-none tracking-tight">
              {stats[2].value}
            </div>
            <p className="text-[10px] sm:text-sm text-muted-foreground mt-0 leading-none truncate mt-2">
              {stats[2].subtitle}
            </p>
          </CardContent>
        </Card>
      )}
    </div>

    {/* Ventas de Hoy por Sucursal */}
    {salesByBranch.length > 0 && (
      <Card className="border-primary/30 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-4 px-4 sm:px-6">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Ventas de Hoy por Sucursal
          </CardTitle>
          <div className="bg-accent p-2 rounded-lg flex-shrink-0">
            <Store className="h-4 w-4 text-primary" />
          </div>
        </CardHeader>
        <CardContent className="px-4 sm:px-6 pb-4 pt-0 space-y-2">
          {salesByBranch.map((branch) => {
            const percentage =
              todaySalesTotal > 0
                ? ((branch.total / todaySalesTotal) * 100).toFixed(1)
                : "0.0";
            return (
              <div
                key={branch.branch}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-border last:border-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {branch.branch}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {branch.count} {branch.count === 1 ? "venta" : "ventas"} · {percentage}% del total
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-primary">
                    {formatCurrency(branch.total)}
                  </p>
                </div>
              </div>
            );
          })}
          {/* Total general */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <p className="text-sm font-semibold text-muted-foreground">Total general</p>
            <div className="text-right">
              <p className="text-sm font-bold">{formatCurrency(todaySalesTotal)}</p>
              <p className="text-[11px] text-muted-foreground">
                {todaySalesCount} {todaySalesCount === 1 ? "venta" : "ventas"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    )}
    </>
  );
}
