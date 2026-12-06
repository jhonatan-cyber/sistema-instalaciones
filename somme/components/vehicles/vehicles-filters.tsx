"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

interface VehiclesFiltersProps {
    search: string;
    onSearchChange: (value: string) => void;
    statusFilter: string;
    onStatusFilterChange: (value: string) => void;
    itemsPerPage: number;
    onItemsPerPageChange: (value: number) => void;
}

export function VehiclesFilters({
    search,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    itemsPerPage,
    onItemsPerPageChange,
}: VehiclesFiltersProps) {
    return (
        <Card>
            <CardContent className="p-4">
                <div className="flex flex-col lg:flex-row gap-4 items-center">
                    {/* Búsqueda principal */}
                    <div className="relative flex-1 w-full lg:w-auto">
                        <label htmlFor="vehicles-search-input" className="text-xs font-medium text-muted-foreground">Buscar:</label>
                        <div className="relative mt-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="vehicles-search-input"
                                value={search}
                                onChange={(e) => onSearchChange(e.target.value)}
                                placeholder="Buscar por placa, marca o modelo..."
                                className="pl-10 pr-10 rounded-full w-full"
                            />
                            {search && (
                                <button
                                    onClick={() => onSearchChange("")}
                                    className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                    aria-label="Limpiar búsqueda"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Filtros en una sola fila */}
                    <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                        <div className="flex flex-col gap-1 min-w-[140px]">
                            <label htmlFor="vehicles-status-filter" className="text-xs font-medium text-muted-foreground">Estado:</label>
                            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
                                <SelectTrigger id="vehicles-status-filter" className="rounded-full w-full">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todas</SelectItem>
                                    <SelectItem value="active">Operativos</SelectItem>
                                    <SelectItem value="inactive">Fuera de Servicio</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col gap-1 min-w-[120px]">
                            <label htmlFor="vehicles-items-per-page" className="text-xs font-medium text-muted-foreground">Registros:</label>
                            <Select value={itemsPerPage.toString()} onValueChange={(value) => onItemsPerPageChange(Number(value))}>
                                <SelectTrigger id="vehicles-items-per-page" className="rounded-full w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="5">5 por página</SelectItem>
                                    <SelectItem value="10">10 por página</SelectItem>
                                    <SelectItem value="20">20 por página</SelectItem>
                                    <SelectItem value="50">50 por página</SelectItem>
                                    <SelectItem value="100">100 por página</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
