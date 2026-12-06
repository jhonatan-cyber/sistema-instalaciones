"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, formatNumber } from "@/lib/format-utils";
import { LucideIcon, TrendingUp, Receipt, Package, Calendar, Building2, DollarSign } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Tipos de configuración para cada card
type CardVariant = "expenses" | "inventory" | "sales";

interface StatItem {
  label: string;
  value: number;
  isCurrency?: boolean;
  isNumber?: boolean;
  color?: string;
  icon?: LucideIcon;
}

interface FinancialCardProps {
  variant: CardVariant;
  isLoading?: boolean;
  // Para expenses
  totalExpenses?: number;
  expensesCount?: number;
  // Para inventory
  totalProducts?: number;
  totalInvestment?: number;
  // Para sales
  totalSales?: number;
  salesInvestment?: number;
  profit?: number;
  profitPercentage?: number;
  // Filtros comunes
  branches?: { id: string; name: string }[];
  selectedBranch?: string;
  onBranchChange?: (branchId: string) => void;
  startDate?: string;
  endDate?: string;
  onStartDateChange?: (date: string) => void;
  onEndDateChange?: (date: string) => void;
}

const CONFIG = {
  expenses: {
    title: "Gastos Realizados",
    icon: "Receipt",
    color: "red",
    bgColor: "bg-red-100 dark:bg-red-900/30",
    textColor: "text-red-600 dark:text-red-400",
    borderColor: "border-red-200 dark:border-red-900",
  },
  inventory: {
    title: "Inversión en Inventario",
    icon: "Package",
    color: "blue",
    bgColor: "bg-blue-100 dark:bg-blue-900/30",
    textColor: "text-blue-600 dark:text-blue-400",
    borderColor: "border-blue-200 dark:border-blue-900",
  },
  sales: {
    title: "Ventas y Ganancias",
    icon: "TrendingUp",
    color: "green",
    bgColor: "bg-green-100 dark:bg-green-900/30",
    textColor: "text-green-600 dark:text-green-400",
    borderColor: "border-green-200 dark:border-green-900",
  },
};

export function FinancialCard({
  variant,
  isLoading,
  totalExpenses = 0,
  expensesCount = 0,
  totalProducts = 0,
  totalInvestment = 0,
  totalSales = 0,
  salesInvestment = 0,
  profit = 0,
  profitPercentage = 0,
  branches = [],
  selectedBranch = "all",
  onBranchChange,
  startDate = "",
  endDate = "",
  onStartDateChange,
  onEndDateChange,
}: FinancialCardProps) {
  const config = CONFIG[variant];
  const isProfit = profit >= 0;

  // Icons dinámicos
  const IconComponent = ({
    Receipt,
    Package,
    TrendingUp,
    Calendar,
    Building2,
    DollarSign,
  } as Record<string, LucideIcon>)[config.icon];

  const CalendarIcon = Calendar;
  const Building2Icon = Building2;
  const DollarSignIcon = DollarSign;
  const PackageIcon = Package;
  const canFilterByDate = Boolean(onStartDateChange && onEndDateChange);

  function toISODate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function applyDateRange(range: "today" | "7d" | "month") {
    if (!onStartDateChange || !onEndDateChange) return;
    const now = new Date();
    const end = new Date(now);
    const start = new Date(now);

    if (range === "today") {
      // start and end are already "today"
    } else if (range === "7d") {
      start.setDate(now.getDate() - 6);
    } else {
      start.setDate(1);
    }

    onStartDateChange(toISODate(start));
    onEndDateChange(toISODate(end));
  }

  if (isLoading) {
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
          <CardTitle className="text-xs sm:text-sm font-medium">
            {config.title}
          </CardTitle>
          <Skeleton className="h-6 w-6 rounded" />
        </CardHeader>
        <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
          <Skeleton className="h-6 sm:h-8 w-24 sm:w-32 mb-4" />
          <Skeleton className="h-8 sm:h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("hover:shadow-md transition-shadow", config.borderColor)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
        <CardTitle className="text-xs sm:text-sm font-medium">
          {config.title}
        </CardTitle>
        <div className={cn("p-1.5 sm:p-2 rounded-lg", config.bgColor)}>
          <IconComponent className={cn("h-3 w-3 sm:h-4 sm:w-4", config.textColor)} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4 px-3 sm:px-6 pb-3 sm:pb-6">
        {/* Contenido según variante */}
        {variant === "expenses" && (
          <div>
            <div className={cn("text-xl sm:text-3xl font-bold", config.textColor)}>
              {formatCurrency(totalExpenses)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {expensesCount} {expensesCount === 1 ? "gasto registrado" : "gastos registrados"}
            </p>
          </div>
        )}

        {variant === "inventory" && (
          <div className="space-y-2">
            <div>
              <div className="text-xl sm:text-2xl font-bold text-blue-600 dark:text-blue-400">
                {formatCurrency(totalInvestment)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {formatNumber(totalProducts)} productos en inventario
              </p>
            </div>
          </div>
        )}

        {variant === "sales" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-2">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <DollarSignIcon className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                <Label className="text-xs text-muted-foreground">Total Ventas</Label>
              </div>
              <div className="text-base sm:text-lg lg:text-xl font-bold text-green-600 dark:text-green-400">
                {formatCurrency(totalSales)}
              </div>
            </div>

            <div className="space-y-1 sm:border-x sm:border-border sm:px-2">
              <div className="flex items-center gap-2">
                <PackageIcon className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                <Label className="text-xs text-muted-foreground">Inversión</Label>
              </div>
              <div className="text-base sm:text-lg lg:text-xl font-semibold text-blue-600 dark:text-blue-400">
                {formatCurrency(salesInvestment)}
              </div>
            </div>

            <div className="space-y-1 pt-2 sm:pt-0 border-t sm:border-t-0">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                <Label className="text-xs text-muted-foreground">Ganancia</Label>
              </div>
              <div className={cn(
                "text-base sm:text-lg lg:text-xl font-bold",
                isProfit ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
              )}>
                {formatCurrency(profit)}
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                {isProfit ? "+" : ""}{profitPercentage.toFixed(2)}% de margen
              </p>
            </div>
          </div>
        )}

        {/* Filtros */}
        {(onBranchChange || onStartDateChange) && (
          <div className="pt-2 border-t">
            {/* Sales y Expenses: sucursal + desde + hasta en una sola fila */}
            {(variant === "sales" || variant === "expenses") ? (
              <div className="space-y-2.5">
                {canFilterByDate && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      className="h-7 rounded-full border px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted"
                      onClick={() => applyDateRange("today")}
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      className="h-7 rounded-full border px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted"
                      onClick={() => applyDateRange("7d")}
                    >
                      Últimos 7 días
                    </button>
                    <button
                      type="button"
                      className="h-7 rounded-full border px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted"
                      onClick={() => applyDateRange("month")}
                    >
                      Mes actual
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
                {onBranchChange && branches.length > 0 && (
                  <div className="min-w-0 xl:col-span-1 md:col-span-2">
                    <Label className="text-xs text-muted-foreground">Sucursal</Label>
                    <Select value={selectedBranch} onValueChange={onBranchChange}>
                      <SelectTrigger className="h-8 w-full min-w-0 text-xs rounded-full">
                        <SelectValue placeholder="Todas" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas</SelectItem>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={branch.id}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {onStartDateChange && onEndDateChange && (
                  <>
                    <div>
                      <Label className="text-xs text-muted-foreground">Desde</Label>
                      <Input
                        type="date"
                        value={startDate}
                        onChange={(e) => onStartDateChange(e.target.value)}
                        className="h-8 w-full min-w-0 text-xs rounded-full"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Hasta</Label>
                      <Input
                        type="date"
                        value={endDate}
                        onChange={(e) => onEndDateChange(e.target.value)}
                        className="h-8 w-full min-w-0 text-xs rounded-full"
                      />
                    </div>
                  </>
                )}
                </div>
              </div>
            ) : (
              /* Inventory: solo sucursal */
              <div>
                {onBranchChange && branches.length > 0 && (
                  <>
                    <div className="flex items-center gap-2 mb-2">
                      <Building2Icon className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
                      <Label className="text-xs font-medium">Filtrar por sucursal</Label>
                    </div>
                    <Select value={selectedBranch} onValueChange={onBranchChange}>
                      <SelectTrigger className="h-8 sm:h-9 text-xs rounded-full">
                        <SelectValue placeholder="Todas las sucursales" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas las sucursales</SelectItem>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={branch.id}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
