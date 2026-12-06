"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, TrendingDown, DollarSign, ShoppingCart, XCircle, Receipt, Building } from "lucide-react";
import { formatCurrency } from "@/lib/format-utils";

interface CashStatsProps {
    totalRecords: number;
    totalIncome: number;
    totalExpenses: number;
    netBalance: number;
    openCashes?: number;
    closedCashes?: number;
    totalSales?: number;
    totalCancelledSales?: number;
    totalExpenseRecords?: number;
    isLoading?: boolean;
}

export function CashStats({
    totalRecords,
    totalIncome,
    totalExpenses,
    netBalance,
    openCashes = 0,
    closedCashes = 0,
    totalSales = 0,
    totalCancelledSales = 0,
    totalExpenseRecords = 0,
    isLoading = false,
}: CashStatsProps) {
    const totalSafe = totalRecords || 0;

    const percent = (value: number) =>
        totalSafe > 0 ? Math.round((value / totalSafe) * 100) : 0;

    if (isLoading) {
    return (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {[...Array(8)].map((_, i) => (
                <Card key={i} className="p-2">
                    <div className="space-y-1">
                        <div className="h-3 bg-muted rounded w-16 animate-pulse"></div>
                        <div className="h-5 bg-muted rounded w-12 animate-pulse"></div>
                        <div className="h-2 bg-muted rounded w-10 animate-pulse"></div>
                    </div>
                </Card>
            ))}
        </div>
    )
    }

    return (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {/* Total Registros */}
            <Card className="p-2 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-medium text-muted-foreground">Total</div>
                    <Wallet className="h-3 w-3 text-primary" />
                </div>
                <div className="text-lg font-bold">{totalRecords}</div>
                <div className="text-xs text-muted-foreground">registros</div>
            </Card>

            {/* Cajas Abiertas */}
            <Card className="p-2 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-medium text-muted-foreground">Abiertas</div>
                    <Building className="h-3 w-3 text-blue-600" />
                </div>
                <div className="text-lg font-bold text-blue-600">{openCashes}</div>
                <div className="text-xs text-muted-foreground">{closedCashes} cerradas</div>
            </Card>

            {/* Total Ventas */}
            <Card className="p-2 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-medium text-muted-foreground">Ventas</div>
                    <ShoppingCart className="h-3 w-3 text-purple-600" />
                </div>
                <div className="text-lg font-bold text-purple-600">{totalSales}</div>
                <div className="text-xs text-muted-foreground">registradas</div>
            </Card>

            {/* Ventas Canceladas */}
            <Card className="p-2 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-medium text-muted-foreground">Canceladas</div>
                    <XCircle className="h-3 w-3 text-orange-600" />
                </div>
                <div className="text-lg font-bold text-orange-600">{totalCancelledSales}</div>
                <div className="text-xs text-muted-foreground">cancelaciones</div>
            </Card>

            {/* Ingresos Totales */}
            <Card className="p-2 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-medium text-muted-foreground">Ingresos</div>
                    <TrendingUp className="h-3 w-3 text-emerald-600" />
                </div>
                <div className="text-sm font-bold text-emerald-600">{formatCurrency(totalIncome)}</div>
                <div className="text-xs text-muted-foreground">totales</div>
            </Card>

            {/* Egresos Totales */}
            <Card className="p-2 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-medium text-muted-foreground">Egresos</div>
                    <TrendingDown className="h-3 w-3 text-red-600" />
                </div>
                <div className="text-sm font-bold text-red-600">{formatCurrency(totalExpenses)}</div>
                <div className="text-xs text-muted-foreground">totales</div>
            </Card>

            {/* Registros Gastos */}
            <Card className="p-2 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-medium text-muted-foreground">Gastos</div>
                    <Receipt className="h-3 w-3 text-amber-600" />
                </div>
                <div className="text-lg font-bold text-amber-600">{totalExpenseRecords}</div>
                <div className="text-xs text-muted-foreground">registros</div>
            </Card>

            {/* Balance Neto */}
            <Card className="p-2 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-1">
                    <div className="text-xs font-medium text-muted-foreground">Balance</div>
                    <DollarSign className={`h-3 w-3 ${netBalance >= 0 ? 'text-emerald-600' : 'text-red-600'}`} />
                </div>
                <div className={`text-sm font-bold ${netBalance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {formatCurrency(netBalance)}
                </div>
                <div className="text-xs text-muted-foreground">
                    {netBalance > 0 ? "positivo" : netBalance < 0 ? "negativo" : "cero"}
                </div>
            </Card>
        </div>
    );
}
