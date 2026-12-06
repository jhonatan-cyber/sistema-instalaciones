"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Pencil, Trash2, Power, PowerOff, MoreVertical, Truck, FileText, Hash, Calendar } from "lucide-react";
import type { Vehicle } from "@/lib/types";

interface VehiclesMobileViewProps {
    vehicles: Vehicle[];
    isLoading: boolean;
    emptyMessage?: string;
    onEdit: (vehicle: Vehicle) => void;
    onDelete: (vehicle: Vehicle) => void;
    onToggleActive: (vehicle: Vehicle, nextActive: boolean) => void;
}

export function VehiclesMobileView({
    vehicles,
    isLoading,
    emptyMessage = "No hay vehículos registrados",
    onEdit,
    onDelete,
    onToggleActive,
}: VehiclesMobileViewProps) {
    return (
        <div className="md:hidden space-y-4">
            {isLoading ? (
                <Card>
                    <CardContent className="p-6 text-center">
                        <p className="text-muted-foreground">Cargando vehículos...</p>
                    </CardContent>
                </Card>
            ) : vehicles.length === 0 ? (
                <Card>
                    <CardContent className="p-6 text-center">
                        <p className="text-muted-foreground">{emptyMessage}</p>
                    </CardContent>
                </Card>
            ) : (
                vehicles.map((vehicle) => (
                    <Card key={vehicle.id} className="border-2 hover:shadow-md transition-shadow">
                        <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-3 mb-3">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-2">
                                        <Truck className="h-4 w-4 text-muted-foreground" />
                                        <h3 className="font-bold text-lg truncate text-primary">{vehicle.placa}</h3>
                                    </div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <Badge
                                            variant={vehicle.activo ? "default" : "secondary"}
                                            className={
                                                vehicle.activo
                                                    ? "bg-emerald-500 hover:bg-emerald-600"
                                                    : "bg-slate-500 hover:bg-slate-600"
                                            }
                                        >
                                            {vehicle.activo ? (
                                                <>
                                                    <Power className="h-3 w-3 mr-1" />
                                                    Operativo
                                                </>
                                            ) : (
                                                <>
                                                    <PowerOff className="h-3 w-3 mr-1" />
                                                    Fuera de Servicio
                                                </>
                                            )}
                                        </Badge>
                                    </div>
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                        >
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                            onClick={() => onEdit(vehicle)}
                                            className="text-blue-600"
                                        >
                                            <Pencil className="h-4 w-4 mr-2" />
                                            Editar
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => onToggleActive(vehicle, !vehicle.activo)}
                                            className={vehicle.activo ? "text-amber-600" : "text-emerald-600"}
                                        >
                                            {vehicle.activo ? (
                                                <>
                                                    <PowerOff className="h-4 w-4 mr-2" />
                                                    Desactivar
                                                </>
                                            ) : (
                                                <>
                                                    <Power className="h-4 w-4 mr-2" />
                                                    Activar
                                                </>
                                            )}
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => onDelete(vehicle)}
                                            className="text-red-600"
                                        >
                                            <Trash2 className="h-4 w-4 mr-2" />
                                            Eliminar
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-3">
                                <div className="space-y-1">
                                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Marca</span>
                                    <p className="text-sm font-medium">{vehicle.marca}</p>
                                </div>
                                <div className="space-y-1">
                                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Modelo</span>
                                    <p className="text-sm font-medium">{vehicle.modelo}</p>
                                </div>
                            </div>

                            <div className="space-y-2 mb-3 pt-3 border-t">
                                {vehicle.anio && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <Calendar className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                                        <span className="text-muted-foreground">Año: {vehicle.anio}</span>
                                    </div>
                                )}
                                {vehicle.color && (
                                    <div className="flex items-center gap-2 text-sm">
                                        <div className="h-3.5 w-3.5 rounded-full border border-muted-foreground/20" style={{ backgroundColor: vehicle.color.toLowerCase() }} />
                                        <span className="text-muted-foreground">Color: {vehicle.color}</span>
                                    </div>
                                )}
                                {vehicle.descripcion && (
                                    <div className="flex items-start gap-2 text-sm">
                                        <FileText className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0 mt-0.5" />
                                        <span className="text-muted-foreground line-clamp-2">{vehicle.descripcion}</span>
                                    </div>
                                )}
                                {vehicle.operators && vehicle.operators.length > 0 && (
                                    <div className="flex items-center gap-2 pt-2">
                                        <div className="flex -space-x-1.5 overflow-hidden">
                                            {vehicle.operators.map((operator) => (
                                                <div
                                                    key={operator.id}
                                                    className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-background bg-slate-100 text-[8px] font-bold text-slate-600"
                                                    title={`${operator.firstName} ${operator.lastName}`}
                                                >
                                                    {operator.firstName.charAt(0)}
                                                    {operator.lastName.charAt(0)}
                                                </div>
                                            ))}
                                        </div>
                                        <span className="text-[10px] text-muted-foreground uppercase font-semibold">Encargados</span>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                ))
            )}
        </div>
    );
}
