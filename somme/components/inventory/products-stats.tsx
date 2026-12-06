"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, AlertTriangle, DollarSign, TrendingUp } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/format-utils";
import { Skeleton } from "@/components/ui/skeleton";

interface ProductsStatsProps {
  total: number;
  active: number;
  lowStock: number;
  inventoryValue: number;
  potentialProfit: number;
  isLoading?: boolean;
}

export function ProductsStats({
  total,
  active,
  lowStock,
  inventoryValue,
  potentialProfit,
  isLoading = false,
}: ProductsStatsProps) {
  const safeTotal = total || 0;
  const inactive = Math.max(0, safeTotal - active);
  const percent = (value: number) =>
    safeTotal > 0 ? Math.round((value / safeTotal) * 100) : 0;

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="p-3">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 p-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </CardHeader>
            <CardContent className="px-2 pt-0 pb-2">
              <Skeleton className="h-8 w-16 mb-1" />
              <Skeleton className="h-3 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-4">
      <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Total de Productos
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-primary/20 to-primary/10 dark:from-primary/30 dark:to-primary/20 p-1.5 rounded-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
              <Package className="h-3.5 w-3.5 text-primary" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-foreground mb-0.5 tracking-tight">
            {formatNumber(safeTotal)}
          </div>
          <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[9px] font-medium leading-tight sm:text-[10px] md:text-xs">
            <span className="text-emerald-600 dark:text-emerald-400">
              Activos: {formatNumber(active)}
            </span>
            <span className="text-muted-foreground">
              Inactivos: {formatNumber(inactive)}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-amber-500/20 bg-gradient-to-br from-card to-amber-500/5 transition-all duration-300 hover:border-amber-500/40 hover:shadow-md hover:shadow-amber-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Stock bajo o crítico
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-amber-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-amber-500/20 to-amber-400/10 dark:from-amber-500/30 dark:to-amber-400/20 p-1.5 rounded-lg border border-amber-500/20 group-hover:scale-105 transition-transform duration-300">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-amber-600 dark:text-amber-400 mb-0.5 tracking-tight">
            {formatNumber(lowStock)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            {safeTotal > 0 ? (
              <>
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {percent(lowStock)}%
                </span>{" "}
                del total
              </>
            ) : (
              "sin productos"
            )}
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-blue-500/20 bg-gradient-to-br from-card to-blue-500/5 transition-all duration-300 hover:border-blue-500/40 hover:shadow-md hover:shadow-blue-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Valor de inventario
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-blue-500/20 to-blue-400/10 dark:from-blue-500/30 dark:to-blue-400/20 p-1.5 rounded-lg border border-blue-500/20 group-hover:scale-105 transition-transform duration-300">
              <DollarSign className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-blue-600 dark:text-blue-400 mb-0.5 tracking-tight">
            {formatCurrency(inventoryValue)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            basado en precio de compra
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-violet-500/20 bg-gradient-to-br from-card to-violet-500/5 transition-all duration-300 hover:border-violet-500/40 hover:shadow-md hover:shadow-violet-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Ganancia posible
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-violet-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-violet-500/20 to-violet-400/10 dark:from-violet-500/30 dark:to-violet-400/20 p-1.5 rounded-lg border border-violet-500/20 group-hover:scale-105 transition-transform duration-300">
              <TrendingUp className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-violet-600 dark:text-violet-400 mb-0.5 tracking-tight">
            {formatCurrency(potentialProfit)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            precio de venta menos inversión
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

