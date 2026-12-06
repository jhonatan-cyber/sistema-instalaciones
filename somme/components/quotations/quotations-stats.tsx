"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, CheckCircle2, XCircle, Clock } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/format-utils";

interface QuotationsStatsProps {
  total: number;
  active: number;
  expired: number;
  converted: number;
  totalValue: number;
}

export function QuotationsStats({
  total,
  active,
  expired,
  converted,
  totalValue,
}: QuotationsStatsProps) {
  const percent = (value: number) =>
    total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <div className="grid grid-cols-2 gap-2 md:gap-3 md:grid-cols-5">
      <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Total Cotizaciones
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-primary/20 to-primary/10 dark:from-primary/30 dark:to-primary/20 p-1.5 rounded-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
              <FileText className="h-3.5 w-3.5 text-primary" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-foreground mb-0.5 tracking-tight">
            {formatNumber(total)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            registros totales
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-emerald-500/20 bg-gradient-to-br from-card to-emerald-500/5 transition-all duration-300 hover:border-emerald-500/40 hover:shadow-md hover:shadow-emerald-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Activas
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-emerald-500/20 to-emerald-400/10 dark:from-emerald-500/30 dark:to-emerald-400/20 p-1.5 rounded-lg border border-emerald-500/20 group-hover:scale-105 transition-transform duration-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-emerald-600 dark:text-emerald-400 mb-0.5 tracking-tight">
            {formatNumber(active)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            {total > 0 ? `${percent(active)}% del total` : "sin datos"}
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-amber-500/20 bg-gradient-to-br from-card to-amber-500/5 transition-all duration-300 hover:border-amber-500/40 hover:shadow-md hover:shadow-amber-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Vencidas
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-amber-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-amber-500/20 to-amber-400/10 dark:from-amber-500/30 dark:to-amber-400/20 p-1.5 rounded-lg border border-amber-500/20 group-hover:scale-105 transition-transform duration-300">
              <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-amber-600 dark:text-amber-400 mb-0.5 tracking-tight">
            {formatNumber(expired)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            {total > 0 ? `${percent(expired)}% del total` : "sin datos"}
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-blue-500/20 bg-gradient-to-br from-card to-blue-500/5 transition-all duration-300 hover:border-blue-500/40 hover:shadow-md hover:shadow-blue-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Convertidas
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-blue-500/20 to-blue-400/10 dark:from-blue-500/30 dark:to-blue-400/20 p-1.5 rounded-lg border border-blue-500/20 group-hover:scale-105 transition-transform duration-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-blue-600 dark:text-blue-400 mb-0.5 tracking-tight">
            {formatNumber(converted)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            {total > 0 ? `${percent(converted)}% del total` : "sin datos"}
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-purple-500/20 bg-gradient-to-br from-card to-purple-500/5 transition-all duration-300 hover:border-purple-500/40 hover:shadow-md hover:shadow-purple-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Valor Total
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-purple-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-purple-500/20 to-purple-400/10 dark:from-purple-500/30 dark:to-purple-400/20 p-1.5 rounded-lg border border-purple-500/20 group-hover:scale-105 transition-transform duration-300">
              <FileText className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-purple-600 dark:text-purple-400 mb-0.5 tracking-tight">
            {formatCurrency(totalValue)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            valor acumulado
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

