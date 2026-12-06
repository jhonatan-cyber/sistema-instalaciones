"use client"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { DollarSign, ShoppingCart, TrendingUp, Clock, Activity } from "lucide-react"
import { formatCurrency } from "@/lib/format-utils"

interface SalesStatsProps {
    stats: {
        total: number;
        pending: number;
        completed: number;
        cancelled: number;
        totalAmount: number;
        completedAmount: number;
        cancelledAmount: number;
    };
    isLoading?: boolean;
    compact?: boolean;
}

export function SalesStats({ stats, isLoading = false, compact = false }: SalesStatsProps) {
    if (isLoading) {
        return (
            <div className="grid gap-2 md:gap-3 grid-cols-2 lg:grid-cols-4" aria-live="polite" aria-busy="true">
                {[...Array(4)].map((_, i) => (
                    <Card key={i} className="border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 p-3">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 p-1.5">
                            <div className="h-3 bg-muted rounded w-16 animate-pulse"></div>
                            <div className="h-6 w-6 bg-muted rounded-lg animate-pulse"></div>
                        </CardHeader>
                        <CardContent className="px-2 pt-0 pb-2">
                            <div className="h-6 bg-muted rounded w-20 animate-pulse mb-1"></div>
                            <div className="h-2.5 bg-muted rounded w-14 animate-pulse"></div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        )
    }

    return (
        <div className="grid gap-2 md:gap-3 grid-cols-2 lg:grid-cols-4">
            <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 hover:shadow-lg transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:transform-none">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 motion-reduce:transition-none" />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
                    <div className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
                        {stats.totalAmount >= 0 ? 'Efectivo' : 'Pérdida'}
                    </div>
                    <div className="p-1.5 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors motion-reduce:transition-none">
                        <DollarSign className="h-3.5 w-3.5 text-primary" />
                    </div>
                </CardHeader>
                <CardContent className="relative z-10 px-2 pt-0 pb-2">
                    <div className={`text-sm sm:text-base md:text-lg lg:text-xl font-bold ${stats.totalAmount >= 0 ? 'text-primary' : 'text-red-600'} tracking-tight`}>
                        {formatCurrency(stats.totalAmount)}
                    </div>
                    <div className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">Ventas Efectivas</div>
                </CardContent>
            </Card>

            <Card className="group p-3 relative overflow-hidden border-2 border-emerald-500/20 bg-gradient-to-br from-card to-emerald-500/5 hover:shadow-lg transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:transform-none">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 motion-reduce:transition-none" />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
                    <div className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
                        Completadas
                    </div>
                    <div className="p-1.5 rounded-lg bg-emerald-500/10 group-hover:bg-emerald-500/20 transition-colors motion-reduce:transition-none">
                        <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                    </div>
                </CardHeader>
                <CardContent className="relative z-10 px-2 pt-0 pb-2">
                    <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-emerald-600 tracking-tight">{stats.completed}</div>
                    <div className="text-[9px] sm:text-[10px] md:text-xs font-medium text-emerald-600 leading-tight">
                        {formatCurrency(stats.completedAmount)}
                    </div>
                </CardContent>
            </Card>

            <Card className="group p-3 relative overflow-hidden border-2 border-red-500/20 bg-gradient-to-br from-card to-red-500/5 hover:shadow-lg transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:transform-none">
                <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 motion-reduce:transition-none" />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
                    <div className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
                        Canceladas
                    </div>
                    <div className="p-1.5 rounded-lg bg-red-500/10 group-hover:bg-red-500/20 transition-colors motion-reduce:transition-none">
                        <Activity className="h-3.5 w-3.5 text-red-600" />
                    </div>
                </CardHeader>
                <CardContent className="relative z-10 px-2 pt-0 pb-2">
                    <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-red-600 tracking-tight">{stats.cancelled}</div>
                    <div className="text-[9px] sm:text-[10px] md:text-xs font-medium text-red-600 leading-tight">
                        {formatCurrency(stats.cancelledAmount)}
                    </div>
                </CardContent>
            </Card>

            <Card className="group p-3 relative overflow-hidden border-2 border-slate-500/20 bg-gradient-to-br from-card to-slate-500/5 hover:shadow-lg transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:transform-none">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 relative z-10 p-1.5">
                    <div className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
                        Total
                    </div>
                    <div className="p-1.5 rounded-lg bg-slate-500/10 group-hover:bg-slate-500/20 transition-colors">
                        <ShoppingCart className="h-3.5 w-3.5 text-slate-600" />
                    </div>
                </CardHeader>
                <CardContent className="relative z-10 px-2 pt-0 pb-2">
                    <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-slate-600 tracking-tight">{stats.total}</div>
                    <div className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">Transacciones</div>
                </CardContent>
            </Card>
        </div>
    )
}
