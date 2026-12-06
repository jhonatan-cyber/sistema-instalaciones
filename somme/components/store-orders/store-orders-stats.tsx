"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock3, Mail, QrCode, ShieldCheck } from "lucide-react";
import { formatNumber } from "@/lib/format-utils";

interface StoreOrdersStatsProps {
  total: number;
  pending: number;
  inReview: number;
  paid: number;
}

export function StoreOrdersStats({
  total,
  pending,
  inReview,
  paid,
}: StoreOrdersStatsProps) {
  const percent = (value: number) =>
    total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <div className="grid grid-cols-2 gap-2 md:gap-3 xl:grid-cols-4">
      <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Pedidos Web
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-primary/20 to-primary/10 dark:from-primary/30 dark:to-primary/20 p-1.5 rounded-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
              <QrCode className="h-3.5 w-3.5 text-primary" />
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

      <Card className="group p-3 relative overflow-hidden border-2 border-amber-500/20 bg-gradient-to-br from-card to-amber-500/5 transition-all duration-300 hover:border-amber-500/40 hover:shadow-md hover:shadow-amber-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Pendientes
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-amber-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-amber-500/20 to-amber-400/10 dark:from-amber-500/30 dark:to-amber-400/20 p-1.5 rounded-lg border border-amber-500/20 group-hover:scale-105 transition-transform duration-300">
              <Clock3 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-amber-600 dark:text-amber-400 mb-0.5 tracking-tight">
            {formatNumber(pending)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            {total > 0 ? `${percent(pending)}% del total` : "sin datos"}
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-sky-500/20 bg-gradient-to-br from-card to-sky-500/5 transition-all duration-300 hover:border-sky-500/40 hover:shadow-md hover:shadow-sky-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-sky-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            En Revision
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-sky-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-sky-500/20 to-sky-400/10 dark:from-sky-500/30 dark:to-sky-400/20 p-1.5 rounded-lg border border-sky-500/20 group-hover:scale-105 transition-transform duration-300">
              <Mail className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-sky-600 dark:text-sky-400 mb-0.5 tracking-tight">
            {formatNumber(inReview)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            {total > 0 ? `${percent(inReview)}% del total` : "sin datos"}
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-emerald-500/20 bg-gradient-to-br from-card to-emerald-500/5 transition-all duration-300 hover:border-emerald-500/40 hover:shadow-md hover:shadow-emerald-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Pagados
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-emerald-500/20 to-emerald-400/10 dark:from-emerald-500/30 dark:to-emerald-400/20 p-1.5 rounded-lg border border-emerald-500/20 group-hover:scale-105 transition-transform duration-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-emerald-600 dark:text-emerald-400 mb-0.5 tracking-tight">
            {formatNumber(paid)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            {total > 0 ? `${percent(paid)}% del total` : "sin datos"}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
