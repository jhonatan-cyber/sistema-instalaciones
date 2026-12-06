"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, TrendingUp, Users, Calendar } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/format-utils";
import type { Commission } from "@/lib/types";

interface CommissionsStatsProps {
  commissions?: Commission[];
}

export function CommissionsStats({ commissions = [] }: CommissionsStatsProps) {
  // Verificación de seguridad
  if (!commissions || !Array.isArray(commissions)) {
    return (
      <div className="grid grid-cols-2 gap-2 md:gap-3 md:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
              <div className="h-3 bg-muted rounded w-16 animate-pulse"></div>
              <div className="h-4 w-4 bg-muted rounded animate-pulse"></div>
            </CardHeader>
            <CardContent className="relative z-10 px-2 pt-0 pb-2">
              <div className="h-5 bg-muted rounded w-20 animate-pulse mb-1"></div>
              <div className="h-3 bg-muted rounded w-12 animate-pulse"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const totalAmount = commissions.reduce((sum, c) => sum + (c.amount || 0), 0);
  const totalCommissions = commissions.length;
  const paidCommissions = commissions.filter(c => c.status === "paid").length;
  const pendingCommissions = commissions.filter(c => c.status !== "paid").length;
  const uniqueSellers = new Set(commissions.map(c => c.sellerId)).size;

  const avgCommissionAmount = totalCommissions > 0 ? totalAmount / totalCommissions : 0;

  return (
    <div className="grid grid-cols-2 gap-2 md:gap-3 md:grid-cols-4">
      <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Monto Total
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-primary/20 to-primary/10 dark:from-primary/30 dark:to-primary/20 p-1.5 rounded-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
              <DollarSign className="h-3.5 w-3.5 text-primary" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-foreground mb-0.5 tracking-tight">
            {formatCurrency(totalAmount)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            en comisiones
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-emerald-500/20 bg-gradient-to-br from-card to-emerald-500/5 transition-all duration-300 hover:border-emerald-500/40 hover:shadow-md hover:shadow-emerald-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Total Comisiones
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-emerald-500/20 to-emerald-400/10 dark:from-emerald-500/30 dark:to-emerald-400/20 p-1.5 rounded-lg border border-emerald-500/20 group-hover:scale-105 transition-transform duration-300">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-emerald-600 dark:text-emerald-400 mb-0.5 tracking-tight">
            {formatNumber(totalCommissions)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            registros totales
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-blue-500/20 bg-gradient-to-br from-card to-blue-500/5 transition-all duration-300 hover:border-blue-500/40 hover:shadow-md hover:shadow-blue-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Usuarios Activos
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-blue-500/20 to-blue-400/10 dark:from-blue-500/30 dark:to-blue-400/20 p-1.5 rounded-lg border border-blue-500/20 group-hover:scale-105 transition-transform duration-300">
              <Users className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-blue-600 dark:text-blue-400 mb-0.5 tracking-tight">
            {formatNumber(uniqueSellers)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            vendedores activos
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-purple-500/20 bg-gradient-to-br from-card to-purple-500/5 transition-all duration-300 hover:border-purple-500/40 hover:shadow-md hover:shadow-purple-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Promedio
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-purple-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-purple-500/20 to-purple-400/10 dark:from-purple-500/30 dark:to-purple-400/20 p-1.5 rounded-lg border border-purple-500/20 group-hover:scale-105 transition-transform duration-300">
              <Calendar className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-purple-600 dark:text-purple-400 mb-0.5 tracking-tight">
            {formatCurrency(avgCommissionAmount)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            por comisión
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
