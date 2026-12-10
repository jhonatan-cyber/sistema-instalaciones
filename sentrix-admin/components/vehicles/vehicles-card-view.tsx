"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { Pencil, Trash2, Power, PowerOff, Truck, Users } from "lucide-react";
import type { Vehicle } from "@/lib/types";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

interface VehiclesCardViewProps {
    vehicles: Vehicle[];
    isLoading: boolean;
    emptyMessage?: string;
    onEdit: (vehicle: Vehicle) => void;
    onDelete: (vehicle: Vehicle) => void;
    onToggleStatus: (vehicle: Vehicle, active: boolean) => void;
    onAssignOperators: (vehicle: Vehicle) => void;
    canEdit?: boolean;
    canDelete?: boolean;
    canToggleStatus?: boolean;
    canAssignOperators?: boolean;
}

export function VehiclesCardView({
    vehicles,
    isLoading,
    emptyMessage = "No hay vehículos registrados",
    onEdit,
    onDelete,
    onToggleStatus,
    onAssignOperators,
    canEdit = true,
    canDelete = true,
    canToggleStatus = true,
    canAssignOperators = true,
}: VehiclesCardViewProps) {
    const router = useRouter();

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                    <Card key={i} className="border-0 shadow-sm overflow-hidden">
                        <div className="h-0.5 bg-muted animate-pulse" />
                        <CardContent className="p-4">
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
                                    <div className="w-12 h-5 rounded-full bg-muted animate-pulse" />
                                </div>
                                <div className="space-y-2">
                                    <div className="h-6 bg-muted rounded w-3/4 animate-pulse" />
                                    <div className="h-4 bg-muted rounded w-1/2 animate-pulse" />
                                </div>
                                <div className="flex gap-1">
                                    <div className="w-6 h-6 rounded-full bg-muted animate-pulse" />
                                    <div className="w-6 h-6 rounded-full bg-muted animate-pulse" />
                                </div>
                                <div className="h-3 bg-muted rounded w-full animate-pulse" />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        );
    }

    if (vehicles.length === 0) {
        return (
            <Card className="border-dashed border-2">
                <CardContent className="p-12 text-center">
                    <div className="mx-auto w-16 h-16 bg-muted/30 rounded-full flex items-center justify-center mb-4">
                        <Truck className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold text-muted-foreground mb-2">No hay vehículos</h3>
                    <p className="text-sm text-muted-foreground">{emptyMessage}</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
            {vehicles.map((vehicle) => (
                <Card
                    key={vehicle.id}
                    className={cn(
                        "group relative h-full cursor-pointer overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card to-muted/20 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg",
                        vehicle.activo ? "" : "opacity-80",
                    )}
                    onClick={() => router.push(`/products-vehicles?vehicleId=${vehicle.id}`)}
                >
                    <div className={cn(
                        "h-1.5 w-full flex-shrink-0 transition-colors",
                        vehicle.activo 
                            ? "bg-emerald-500"
                            : "bg-slate-300 dark:bg-slate-700"
                    )} />

                    <CardContent className="flex h-full flex-col p-5">
                        <div className="mb-4 flex items-start justify-between gap-3">
                            <div className={cn(
                                "flex h-9 w-9 items-center justify-center rounded-xl border transition-colors",
                                vehicle.activo 
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-900/50 dark:bg-emerald-900/20" 
                                    : "border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800"
                            )}>
                                <Truck className="h-4 w-4" />
                            </div>
                            <div className={cn(
                                "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
                                vehicle.activo 
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" 
                                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            )}>
                                {vehicle.activo ? 'Activo' : 'Inactivo'}
                            </div>
                        </div>

                        <div className="flex-1 space-y-3">
                            <div className="space-y-1">
                                <h3 className="text-xl font-extrabold tracking-tight text-foreground group-hover:text-primary">
                                    {vehicle.placa}
                                </h3>
                                <p className="text-sm font-medium text-muted-foreground">
                                    {vehicle.marca} {vehicle.modelo}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                    {vehicle.color && (
                                        <span className="rounded-full border border-border/70 bg-background/80 px-2 py-0.5">
                                            {vehicle.color}
                                        </span>
                                    )}
                                    {vehicle.anio && (
                                        <span className="rounded-full border border-border/70 bg-background/80 px-2 py-0.5">
                                            {vehicle.anio}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {vehicle.operators && vehicle.operators.length > 0 && (
                                <div className="flex items-center gap-1">
                                    {vehicle.operators.slice(0, 2).map((operator) => (
                                        <Tooltip key={operator.id}>
                                            <TooltipTrigger asChild>
                                                <div
                                                    className="flex h-6 w-6 cursor-default items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                                >
                                                    {operator.firstName.charAt(0)}
                                                </div>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{operator.firstName} {operator.lastName}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    ))}
                                    {vehicle.operators.length > 2 && (
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <div className="flex h-6 w-6 cursor-default items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                    +{vehicle.operators.length - 2}
                                                </div>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{vehicle.operators.slice(2).map((op) => `${op.firstName} ${op.lastName}`).join(', ')}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    )}
                                </div>
                            )}

                            {vehicle.descripcion && (
                                <div className="border-t border-border/60 pt-2">
                                    <p className="line-clamp-2 text-xs text-muted-foreground">
                                        {vehicle.descripcion}
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="mt-4 flex flex-shrink-0 items-center justify-center gap-1 border-t border-border/60 pt-3">
                            {canEdit && (
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Editar vehículo"
                                            className="h-8 w-8 text-foreground hover:text-foreground hover:bg-muted"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onEdit(vehicle);
                                            }}
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>Editar</p>
                                    </TooltipContent>
                                </Tooltip>
                            )}
                            {canAssignOperators && (
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Asignar encargados"
                                            className="h-8 w-8 text-foreground hover:text-foreground hover:bg-muted"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onAssignOperators(vehicle);
                                            }}
                                        >
                                            <Users className="h-4 w-4" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>Asignar Encargados</p>
                                    </TooltipContent>
                                </Tooltip>
                            )}
                            {canToggleStatus && (
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label={vehicle.activo ? "Desactivar vehículo" : "Activar vehículo"}
                                            className={vehicle.activo 
                                                ? "h-8 w-8 text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-900/20" 
                                                : "h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                                            }
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onToggleStatus(vehicle, !vehicle.activo);
                                            }}
                                        >
                                            {vehicle.activo ? (
                                                <PowerOff className="h-4 w-4" />
                                            ) : (
                                                <Power className="h-4 w-4" />
                                            )}
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>{vehicle.activo ? "Desactivar" : "Activar"}</p>
                                    </TooltipContent>
                                </Tooltip>
                            )}
                            {canDelete && (
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Eliminar vehículo"
                                            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onDelete(vehicle);
                                            }}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>Eliminar</p>
                                    </TooltipContent>
                                </Tooltip>
                            )}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}
