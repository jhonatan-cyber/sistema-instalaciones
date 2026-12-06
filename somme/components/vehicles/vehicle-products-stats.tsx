"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Truck, AlertTriangle, CircleDollarSign } from "lucide-react";
import { formatNumber, formatCurrency } from "@/lib/format-utils";

interface VehicleProductsStatsProps {
    totalItems: number;
    totalProducts: number;
    lowStockItems: number;
    totalValue: number;
}

export function VehicleProductsStats({
    totalItems,
    totalProducts,
    lowStockItems,
    totalValue,
}: VehicleProductsStatsProps) {
    return (
        <div className="grid grid-cols-2 gap-2 md:gap-3 md:grid-cols-4">
            <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 p-1">
                    <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold">Total Unidades</CardTitle>
                    <div className="bg-primary/20 p-1.5 rounded-lg">
                        <Package className="h-3.5 w-3.5 text-primary" />
                    </div>
                </CardHeader>
                <CardContent className="px-2 py-1 pt-0">
                    <div className="text-sm sm:text-lg font-bold">{formatNumber(totalItems)}</div>
                    <p className="text-[9px] sm:text-xs text-muted-foreground">unidades en total</p>
                </CardContent>
            </Card>

            <Card className="group p-3 relative overflow-hidden border-2 border-blue-500/20 bg-gradient-to-br from-card to-blue-500/5 transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 p-1">
                    <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold">Productos Distintos</CardTitle>
                    <div className="bg-blue-500/20 p-1.5 rounded-lg">
                        <Truck className="h-3.5 w-3.5 text-blue-600" />
                    </div>
                </CardHeader>
                <CardContent className="px-2 py-1 pt-0">
                    <div className="text-sm sm:text-lg font-bold">{formatNumber(totalProducts)}</div>
                    <p className="text-[9px] sm:text-xs text-muted-foreground">SKUs asignados</p>
                </CardContent>
            </Card>

            <Card className="group p-3 relative overflow-hidden border-2 border-amber-500/20 bg-gradient-to-br from-card to-amber-500/5 transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 p-1">
                    <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold">Stock Bajo</CardTitle>
                    <div className="bg-amber-500/20 p-1.5 rounded-lg">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    </div>
                </CardHeader>
                <CardContent className="px-2 py-1 pt-0">
                    <div className="text-sm sm:text-lg font-bold text-amber-600">{formatNumber(lowStockItems)}</div>
                    <p className="text-[9px] sm:text-xs text-muted-foreground">productos para reponer</p>
                </CardContent>
            </Card>

            <Card className="group p-3 relative overflow-hidden border-2 border-emerald-500/20 bg-gradient-to-br from-card to-emerald-500/5 transition-all duration-300">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 p-1">
                    <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold">Valor Inventario</CardTitle>
                    <div className="bg-emerald-500/20 p-1.5 rounded-lg">
                        <CircleDollarSign className="h-3.5 w-3.5 text-emerald-600" />
                    </div>
                </CardHeader>
                <CardContent className="px-2 py-1 pt-0">
                    <div className="text-sm sm:text-lg font-bold text-emerald-600">{formatCurrency(totalValue)}</div>
                    <p className="text-[9px] sm:text-xs text-muted-foreground">valor estimado venta</p>
                </CardContent>
            </Card>
        </div>
    );
}
