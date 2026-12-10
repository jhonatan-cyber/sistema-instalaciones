"use client";

import { useMemo } from "react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    CheckCircle2,
    Clock,
    AlertCircle,
    XCircle,
    Calendar,
    Wrench,
} from "lucide-react";
import { normalizeInstallationStatus, isInstallationTerminal } from "./installation-status";
import type { Sale } from "@/lib/types";

interface CalendarLegendProps {
    sales: Sale[];
}

export function CalendarLegend({ sales }: CalendarLegendProps) {
    // Calcular estadísticas
    const stats = useMemo(() => {
        const now = new Date();
        let pending = 0;
        let scheduled = 0;
        let inProgress = 0;
        let completed = 0;
        let cancelled = 0;
        let overdue = 0;

        sales.forEach((sale) => {
            const status = normalizeInstallationStatus(sale.installationStatus);

            // Verificar si está atrasada
            if (
                sale.installationScheduledAt &&
                !isInstallationTerminal(status)
            ) {
                const scheduledDate = new Date(sale.installationScheduledAt);
                if (scheduledDate < now) {
                    overdue++;
                }
            }

            switch (status) {
                case "pendiente":
                case "sin_instalacion":
                    pending++;
                    break;
                case "programada":
                    scheduled++;
                    break;
                case "en-progreso":
                    inProgress++;
                    break;
                case "completada":
                    completed++;
                    break;
                case "cancelada":
                    cancelled++;
                    break;
            }
        });

        return {
            pending,
            scheduled,
            inProgress,
            completed,
            cancelled,
            overdue,
            total: sales.length,
        };
    }, [sales]);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Leyenda de estados */}
            <Card>
                <CardHeader className="pb-3 sm:pb-6">
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                        <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
                        Leyenda de Estados
                    </CardTitle>
                    <CardDescription className="text-xs sm:text-sm">
                        Colores según el estado de instalación
                    </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                    <div className="space-y-2 sm:space-y-3">
                        <div className="flex items-center gap-2 sm:gap-3">
                            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-red-100 border-2 border-red-200 rounded shrink-0"></div>
                            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                                <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4 text-red-600 shrink-0" />
                                <span className="text-xs sm:text-sm font-medium truncate">Atrasadas</span>
                            </div>
                            <span className="ml-auto text-xs sm:text-sm text-gray-600 font-semibold shrink-0">
                                {stats.overdue}
                            </span>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-yellow-100 border-2 border-yellow-200 rounded shrink-0"></div>
                            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                                <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-600 shrink-0" />
                                <span className="text-xs sm:text-sm font-medium truncate">Pendientes</span>
                            </div>
                            <span className="ml-auto text-xs sm:text-sm text-gray-600 font-semibold shrink-0">
                                {stats.pending}
                            </span>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-blue-100 border-2 border-blue-200 rounded shrink-0"></div>
                            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                                <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-blue-600 shrink-0" />
                                <span className="text-xs sm:text-sm font-medium truncate">Programadas</span>
                            </div>
                            <span className="ml-auto text-xs sm:text-sm text-gray-600 font-semibold shrink-0">
                                {stats.scheduled}
                            </span>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-orange-100 border-2 border-orange-200 rounded shrink-0"></div>
                            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                                <Wrench className="h-3 w-3 sm:h-4 sm:w-4 text-orange-600 shrink-0" />
                                <span className="text-xs sm:text-sm font-medium truncate">En Progreso</span>
                            </div>
                            <span className="ml-auto text-xs sm:text-sm text-gray-600 font-semibold shrink-0">
                                {stats.inProgress}
                            </span>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-green-100 border-2 border-green-200 rounded shrink-0"></div>
                            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                                <CheckCircle2 className="h-3 w-3 sm:h-4 sm:w-4 text-green-600 shrink-0" />
                                <span className="text-xs sm:text-sm font-medium truncate">Completadas</span>
                            </div>
                            <span className="ml-auto text-xs sm:text-sm text-gray-600 font-semibold shrink-0">
                                {stats.completed}
                            </span>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-3">
                            <div className="w-3 h-3 sm:w-4 sm:h-4 bg-gray-100 border-2 border-gray-200 rounded shrink-0"></div>
                            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
                                <XCircle className="h-3 w-3 sm:h-4 sm:w-4 text-gray-600 shrink-0" />
                                <span className="text-xs sm:text-sm font-medium truncate">Canceladas</span>
                            </div>
                            <span className="ml-auto text-xs sm:text-sm text-gray-600 font-semibold shrink-0">
                                {stats.cancelled}
                            </span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Resumen estadístico */}
            <Card>
                <CardHeader className="pb-3 sm:pb-6">
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                        <Wrench className="h-4 w-4 sm:h-5 sm:w-5" />
                        Resumen de Instalaciones
                    </CardTitle>
                    <CardDescription className="text-xs sm:text-sm">Estadísticas generales</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                    <div className="space-y-3 sm:space-y-4">
                        <div className="flex items-center justify-between p-2 sm:p-3 bg-blue-50 rounded-lg border border-blue-200">
                            <span className="text-xs sm:text-sm font-medium text-blue-900">
                                Total de Instalaciones
                            </span>
                            <span className="text-xl sm:text-2xl font-bold text-blue-700">
                                {stats.total}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:gap-3">
                            <div className="p-2 sm:p-3 bg-green-50 rounded-lg border border-green-200">
                                <div className="text-xs text-green-700 font-medium mb-1">
                                    Completadas
                                </div>
                                <div className="text-lg sm:text-xl font-bold text-green-800">
                                    {stats.completed}
                                </div>
                                <div className="text-xs text-green-600 mt-1">
                                    {stats.total > 0
                                        ? Math.round((stats.completed / stats.total) * 100)
                                        : 0}
                                    % del total
                                </div>
                            </div>

                            <div className="p-2 sm:p-3 bg-orange-50 rounded-lg border border-orange-200">
                                <div className="text-xs text-orange-700 font-medium mb-1">
                                    En Progreso
                                </div>
                                <div className="text-lg sm:text-xl font-bold text-orange-800">
                                    {stats.inProgress}
                                </div>
                                <div className="text-xs text-orange-600 mt-1">
                                    {stats.total > 0
                                        ? Math.round((stats.inProgress / stats.total) * 100)
                                        : 0}
                                    % del total
                                </div>
                            </div>
                        </div>

                        {stats.overdue > 0 && (
                            <div className="p-2 sm:p-3 bg-red-50 rounded-lg border border-red-200">
                                <div className="flex items-center gap-2">
                                    <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-red-600 shrink-0" />
                                    <div className="min-w-0">
                                        <div className="text-xs sm:text-sm font-semibold text-red-900">
                                            ¡Atención! {stats.overdue} instalaciones atrasadas
                                        </div>
                                        <div className="text-xs text-red-700 mt-1">
                                            Requieren atención inmediata
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
