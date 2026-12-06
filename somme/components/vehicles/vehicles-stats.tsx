"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Truck, Power, PowerOff, Users } from "lucide-react";
import { formatNumber } from "@/lib/format-utils";

interface VehiclesStatsProps {
    total: number;
    active: number;
    inactive: number;
    withOperators: number;
}

export function VehiclesStats({
    total,
    active,
    inactive,
    withOperators,
}: VehiclesStatsProps) {
    const totalSafe = total || 0;

    const percent = (value: number) =>
        totalSafe > 0 ? Math.round((value / totalSafe) * 100) : 0;

    return (
        <div className="grid grid-cols-2 gap-2 md:gap-3 md:grid-cols-4">
            {/* Total vehículos */}
            <Card className="group p-3 relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-card to-primary/5 transition-all duration-300 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-0.5">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-0.5 sm:pb-1 md:pb-1 relative z-10 p-1.5 sm:p-1 md:p-1">
                    <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
                        Total de Vehículos
                    </CardTitle>
                    <div className="relative">
                        <div className="absolute inset-0 bg-primary/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
                        <div className="relative bg-gradient-to-br from-primary/20 to-primary/10 dark:from-primary/30 dark:to-primary/20 p-1 sm:p-1 md:p-1.5 rounded-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
                            <Truck className="h-3 w-3 sm:h-3 sm:w-3 md:h-3.5 md:w-3.5 text-primary" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="relative z-10 px-2 py-1 sm:px-2.5 sm:py-1.5 md:px-2.5 md:py-1.5 pt-0">
                    <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-foreground mb-0.5 sm:mb-0.5 md:mb-1 tracking-tight">
                        {formatNumber(totalSafe)}
                    </div>
                    <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
                        vehículos registrados
                    </p>
                </CardContent>
            </Card>

            {/* Activos */}
            <Card className="group p-3 relative overflow-hidden border-2 border-emerald-500/20 bg-gradient-to-br from-card to-emerald-500/5 transition-all duration-300 hover:border-emerald-500/40 hover:shadow-md hover:shadow-emerald-500/10 hover:-translate-y-0.5">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-1 md:pb-1 relative z-10 p-1 sm:p-1 md:p-1">
                    <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
                        Operativos
                    </CardTitle>
                    <div className="relative">
                        <div className="absolute inset-0 bg-emerald-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
                        <div className="relative bg-gradient-to-br from-emerald-500/20 to-emerald-400/10 dark:from-emerald-500/30 dark:to-emerald-400/20 p-1 sm:p-1 md:p-1 rounded-lg border border-emerald-500/20 group-hover:scale-105 transition-transform duration-300">
                            <Power className="h-3 w-3 sm:h-3 sm:w-3 md:h-3.5 md:w-3.5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="relative z-10 px-2 py-1 sm:px-2.5 sm:py-1.5 md:px-2.5 md:py-1.5 pt-0">
                    <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-emerald-600 dark:text-emerald-400 mb-0.5 sm:mb-0.5 md:mb-1 tracking-tight">
                        {formatNumber(active)}
                    </div>
                    <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
                        {totalSafe > 0 ? (
                            <>
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                    {percent(active)}%
                                </span>{" "}
                                del total
                            </>
                        ) : (
                            "sin vehículos"
                        )}
                    </p>
                </CardContent>
            </Card>

            {/* Inactivos */}
            <Card className="group p-3 relative overflow-hidden border-2 border-slate-500/20 bg-gradient-to-br from-card to-slate-500/5 transition-all duration-300 hover:border-slate-500/40 hover:shadow-md hover:shadow-slate-500/10 hover:-translate-y-0.5">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-1 md:pb-1 relative z-10 p-1 sm:p-1 md:p-1">
                    <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
                        Fuera de Servicio
                    </CardTitle>
                    <div className="relative">
                        <div className="absolute inset-0 bg-slate-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
                        <div className="relative bg-gradient-to-br from-slate-500/20 to-slate-400/10 dark:from-slate-500/30 dark:to-slate-400/20 p-1 sm:p-1 md:p-1 rounded-lg border border-slate-500/20 group-hover:scale-105 transition-transform duration-300">
                            <PowerOff className="h-3 w-3 sm:h-3 sm:w-3 md:h-3.5 md:w-3.5 text-slate-600 dark:text-slate-300" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="relative z-10 px-2 py-1 sm:px-2.5 sm:py-1.5 md:px-2.5 md:py-1.5 pt-0">
                    <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-slate-700 dark:text-slate-200 mb-0.5 sm:mb-0.5 md:mb-1 tracking-tight">
                        {formatNumber(inactive)}
                    </div>
                    <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
                        {totalSafe > 0 ? (
                            <>
                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                    {percent(inactive)}%
                                </span>{" "}
                                del total
                            </>
                        ) : (
                            "sin vehículos"
                        )}
                    </p>
                </CardContent>
            </Card>

            {/* Con Operadores */}
            <Card className="group p-3 relative overflow-hidden border-2 border-purple-500/20 bg-gradient-to-br from-card to-purple-500/5 transition-all duration-300 hover:border-purple-500/40 hover:shadow-md hover:shadow-purple-500/10 hover:-translate-y-0.5">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-1 md:pb-1 relative z-10 p-1 sm:p-1 md:p-1">
                    <CardTitle className="text-[10px] sm:text-xs md:text-sm font-semibold text-foreground/90 leading-tight">
                        Con Operadores
                    </CardTitle>
                    <div className="relative">
                        <div className="absolute inset-0 bg-purple-500/20 rounded-xl blur-md group-hover:blur-lg transition-all duration-300" />
                        <div className="relative bg-gradient-to-br from-purple-500/20 to-purple-400/10 dark:from-purple-500/30 dark:to-purple-400/20 p-1 sm:p-1 md:p-1 rounded-lg border border-purple-500/20 group-hover:scale-105 transition-transform duration-300">
                            <Users className="h-3 w-3 sm:h-3 sm:w-3 md:h-3.5 md:w-3.5 text-purple-600 dark:text-purple-400" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="relative z-10 px-2 py-1 sm:px-2.5 sm:py-1.5 md:px-2.5 md:py-1.5 pt-0">
                    <div className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-purple-600 dark:text-purple-400 mb-0.5 sm:mb-0.5 md:mb-1 tracking-tight">
                        {formatNumber(withOperators)}
                    </div>
                    <p className="text-[9px] sm:text-[10px] md:text-xs font-medium text-muted-foreground leading-tight">
                        {totalSafe > 0 ? (
                            <>
                                <span className="font-semibold text-purple-600 dark:text-purple-400">
                                    {percent(withOperators)}%
                                </span>{" "}
                                del total
                            </>
                        ) : (
                            "sin vehículos"
                        )}
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
