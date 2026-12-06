"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Receipt, Tag, TrendingUp } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/format-utils";

interface ExpensesStatsProps {
  totalExpenses: number;
  totalAmount: number;
  categoriesCount: number;
  topCategory: string;
}

export function ExpensesStats({
  totalExpenses,
  totalAmount,
  categoriesCount,
  topCategory,
}: ExpensesStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-2 md:gap-3 md:grid-cols-4">
      <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Total Gastos
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-primary/20 to-primary/10 dark:from-primary/30 dark:to-primary/20 p-1.5 rounded-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
              <Receipt className="h-3.5 w-3.5 text-primary" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-foreground mb-0.5 tracking-tight">
            {formatNumber(totalExpenses)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            gastos registrados
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-red-500/20 bg-gradient-to-br from-card to-red-500/5 transition-all duration-300 hover:border-red-500/40 hover:shadow-md hover:shadow-red-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Monto Total
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-red-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-red-500/20 to-red-400/10 dark:from-red-500/30 dark:to-red-400/20 p-1.5 rounded-lg border border-red-500/20 group-hover:scale-105 transition-transform duration-300">
              <DollarSign className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-red-600 dark:text-red-400 mb-0.5 tracking-tight">
            {formatCurrency(totalAmount)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            gastado en total
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-purple-500/20 bg-gradient-to-br from-card to-purple-500/5 transition-all duration-300 hover:border-purple-500/40 hover:shadow-md hover:shadow-purple-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Categorías
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-purple-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-purple-500/20 to-purple-400/10 dark:from-purple-500/30 dark:to-purple-400/20 p-1.5 rounded-lg border border-purple-500/20 group-hover:scale-105 transition-transform duration-300">
              <Tag className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-purple-600 dark:text-purple-400 mb-0.5 tracking-tight">
            {formatNumber(categoriesCount)}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            categorías activas
          </p>
        </CardContent>
      </Card>

      <Card className="group p-3 relative overflow-hidden border-2 border-emerald-500/20 bg-gradient-to-br from-card to-emerald-500/5 transition-all duration-300 hover:border-emerald-500/40 hover:shadow-md hover:shadow-emerald-500/10 hover:-translate-y-0.5">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
          <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
            Categoría Principal
          </CardTitle>
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
            <div className="relative bg-gradient-to-br from-emerald-500/20 to-emerald-400/10 dark:from-emerald-500/30 dark:to-emerald-400/20 p-1.5 rounded-lg border border-emerald-500/20 group-hover:scale-105 transition-transform duration-300">
              <TrendingUp className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="relative z-10 px-2 pt-0 pb-2">
          <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-emerald-600 dark:text-emerald-400 mb-0.5 tracking-tight truncate">
            {topCategory}
          </div>
          <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
            con más gastos
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
