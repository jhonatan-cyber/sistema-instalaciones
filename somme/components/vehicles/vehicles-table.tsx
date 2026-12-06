"use client";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { Pencil, Trash2, Power, PowerOff, Users } from "lucide-react";
import type { Vehicle } from "@/lib/types";

interface VehiclesTableProps {
    vehicles: Vehicle[];
    isLoading: boolean;
    emptyMessage: string;
    onEdit: (vehicle: Vehicle) => void;
    onDelete: (vehicle: Vehicle) => void;
    onToggleActive: (vehicle: Vehicle, nextActive: boolean) => void;
    onAssignOperators: (vehicle: Vehicle) => void;
}

export function VehiclesTable({
    vehicles,
    isLoading,
    emptyMessage,
    onEdit,
    onDelete,
    onToggleActive,
    onAssignOperators,
}: VehiclesTableProps) {
    return (
        <div className="space-y-4 hidden md:block">
            <div className="rounded-lg border bg-card shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Placa</TableHead>
                            <TableHead>Marca / Modelo</TableHead>
                            <TableHead>Año / Color</TableHead>
                            <TableHead>Encargados</TableHead>
                            <TableHead>Estado</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8">
                                    Cargando...
                                </TableCell>
                            </TableRow>
                        ) : vehicles.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={5}
                                    className="text-center py-8 text-muted-foreground"
                                >
                                    {emptyMessage}
                                </TableCell>
                            </TableRow>
                        ) : (
                            vehicles.map((vehicle) => (
                                <TableRow key={vehicle.id} className="hover:bg-muted/5">
                                    <TableCell className="font-bold">{vehicle.placa}</TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium text-sm">{vehicle.marca}</span>
                                            <span className="text-xs text-muted-foreground">{vehicle.modelo}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="text-sm">{vehicle.anio || "-"}</span>
                                            <span className="text-xs text-muted-foreground">{vehicle.color || "-"}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex -space-x-2 overflow-hidden">
                                            {vehicle.operators && vehicle.operators.length > 0 ? (
                                                vehicle.operators.map((operator) => (
                                                    <Tooltip key={operator.id}>
                                                        <TooltipTrigger asChild>
                                                            <div className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-slate-100 text-[10px] font-bold text-slate-600 ring-2 ring-transparent transition-all hover:z-10 hover:ring-primary/20">
                                                                {operator.firstName.charAt(0)}
                                                                {operator.lastName.charAt(0)}
                                                            </div>
                                                        </TooltipTrigger>
                                                        <TooltipContent>
                                                            <p>{operator.firstName} {operator.lastName}</p>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                ))
                                            ) : (
                                                <span className="text-xs text-muted-foreground italic text-nowrap">Sin asignar</span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {(() => {
                                            const isActive = vehicle.activo;
                                            const label = isActive ? "Operativo" : "Fuera de Servicio";
                                            const className = isActive
                                                ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                                                : "bg-slate-100 text-slate-700 border border-slate-200";
                                            return (
                                                <span
                                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${className}`}
                                                >
                                                    {label}
                                                </span>
                                            );
                                        })()}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-purple-600 hover:bg-purple-50"
                                                        onClick={() => onAssignOperators(vehicle)}
                                                    >
                                                        <Users className="h-4 w-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Asignar encargados</p>
                                                </TooltipContent>
                                            </Tooltip>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className={
                                                            vehicle.activo
                                                                ? "text-amber-600 hover:bg-amber-50"
                                                                : "text-emerald-600 hover:bg-emerald-50"
                                                        }
                                                        onClick={() =>
                                                            onToggleActive(vehicle, !vehicle.activo)
                                                        }
                                                    >
                                                        <span className="sr-only">
                                                            {vehicle.activo
                                                                ? "Desactivar vehículo"
                                                                : "Activar vehículo"}
                                                        </span>
                                                        {vehicle.activo ? (
                                                            <PowerOff className="h-4 w-4" />
                                                        ) : (
                                                            <Power className="h-4 w-4" />
                                                        )}
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>
                                                        {vehicle.activo
                                                            ? "Marcar fuera de servicio"
                                                            : "Marcar operativo"}
                                                    </p>
                                                </TooltipContent>
                                            </Tooltip>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-blue-600 hover:bg-blue-50"
                                                        onClick={() => onEdit(vehicle)}
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Editar vehículo</p>
                                                </TooltipContent>
                                            </Tooltip>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-red-600 hover:bg-red-50"
                                                        onClick={() => onDelete(vehicle)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    <p>Eliminar vehículo</p>
                                                </TooltipContent>
                                            </Tooltip>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
