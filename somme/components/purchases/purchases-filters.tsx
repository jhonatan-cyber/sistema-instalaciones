"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

interface PurchasesFiltersProps {
    search: string;
    onSearchChange: (value: string) => void;
    statusFilter: string;
    onStatusFilterChange: (value: string) => void;
    dateFilter: string;
    onDateFilterChange: (value: string) => void;
    itemsPerPage: number;
    onItemsPerPageChange: (value: number) => void;
}

export function PurchasesFilters({
    search,
    onSearchChange,
    statusFilter,
    onStatusFilterChange,
    dateFilter,
    onDateFilterChange,
    itemsPerPage,
    onItemsPerPageChange,
}: PurchasesFiltersProps) {
    return (
        <>
            <div className="hidden md:block">
                <Card>
                    <CardContent className="p-4">
                        <div className="flex flex-col lg:flex-row gap-4 items-center">
                            {/* Búsqueda principal */}
                            <div className="relative flex-1 w-full lg:w-auto">
                        <label htmlFor="search-input" className="text-xs font-medium text-muted-foreground">Buscar:</label>
                        <div className="relative mt-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="search-input"
                                value={search}
                                onChange={(e) => onSearchChange(e.target.value)}
                                placeholder="Buscar por proveedor, código, notas..."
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

                    {/* Filtros en dos columnas en mobile */}
                    <div className="grid grid-cols-2 gap-2 w-full lg:w-auto lg:flex lg:flex-wrap lg:items-center">
                        <div className="flex flex-col gap-1 min-w-[140px]">
                            <label htmlFor="status-filter" className="text-xs font-medium text-muted-foreground">Estado:</label>
                            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
                                <SelectTrigger id="status-filter" className="rounded-full w-full">
                                    <SelectValue placeholder="Todos" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos</SelectItem>
                                    <SelectItem value="borrador">Borradores</SelectItem>
                                    <SelectItem value="recibida">Recibidas</SelectItem>
                                    <SelectItem value="parcial">Parciales</SelectItem>
                                    <SelectItem value="pagada">Pagadas</SelectItem>
                                    <SelectItem value="anulada">Anuladas</SelectItem>
                                    {/* Legacy filters for backward compatibility */}
                                    <SelectItem value="pendiente">Pendientes (legacy)</SelectItem>
                                    <SelectItem value="finalizado">Finalizadas (legacy)</SelectItem>
                                    <SelectItem value="cancelada">Canceladas (legacy)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col gap-1 min-w-[140px]">
                            <label htmlFor="date-filter" className="text-xs font-medium text-muted-foreground">Fecha:</label>
                            <Select value={dateFilter} onValueChange={onDateFilterChange}>
                                <SelectTrigger id="date-filter" className="rounded-full w-full">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todas las fechas</SelectItem>
                                    <SelectItem value="today">Hoy</SelectItem>
                                    <SelectItem value="yesterday">Ayer</SelectItem>
                                    <SelectItem value="thisWeek">Esta semana</SelectItem>
                                    <SelectItem value="thisMonth">Este mes</SelectItem>
                                    <SelectItem value="lastMonth">Mes pasado</SelectItem>
                                    <SelectItem value="thisYear">Este año</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col gap-1 min-w-[120px]">
                            <label htmlFor="items-per-page" className="text-xs font-medium text-muted-foreground">Registros:</label>
                            <Select value={itemsPerPage.toString()} onValueChange={(value) => onItemsPerPageChange(Number(value))}>
                                <SelectTrigger id="items-per-page" className="rounded-full w-full">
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
            </div>
            <div className="md:hidden space-y-3">
                <div className="flex flex-col gap-3">
                    {/* Búsqueda principal */}
                    <div className="relative flex-1 w-full">
                        <label htmlFor="search-input" className="text-xs font-medium text-muted-foreground">Buscar:</label>
                        <div className="relative mt-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                id="search-input"
                                value={search}
                                onChange={(e) => onSearchChange(e.target.value)}
                                placeholder="Buscar por proveedor, código, notas..."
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
                    {/* Filtros en dos columnas en mobile */}
                    <div className="grid grid-cols-2 gap-2 w-full">
                        <div className="flex flex-col gap-1">
                            <label htmlFor="status-filter" className="text-xs font-medium text-muted-foreground">Estado:</label>
                            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
                                <SelectTrigger id="status-filter" className="rounded-full w-full">
                                    <SelectValue placeholder="Todos" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos</SelectItem>
                                    <SelectItem value="borrador">Borradores</SelectItem>
                                    <SelectItem value="recibida">Recibidas</SelectItem>
                                    <SelectItem value="parcial">Parciales</SelectItem>
                                    <SelectItem value="pagada">Pagadas</SelectItem>
                                    <SelectItem value="anulada">Anuladas</SelectItem>
                                    {/* Legacy filters */}
                                    <SelectItem value="pendiente">Pendientes (legacy)</SelectItem>
                                    <SelectItem value="finalizado">Finalizadas (legacy)</SelectItem>
                                    <SelectItem value="cancelada">Canceladas (legacy)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col gap-1">
                            <label htmlFor="date-filter" className="text-xs font-medium text-muted-foreground">Fecha:</label>
                            <Select value={dateFilter} onValueChange={onDateFilterChange}>
                                <SelectTrigger id="date-filter" className="rounded-full">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todas las fechas</SelectItem>
                                    <SelectItem value="today">Hoy</SelectItem>
                                    <SelectItem value="yesterday">Ayer</SelectItem>
                                    <SelectItem value="thisWeek">Esta semana</SelectItem>
                                    <SelectItem value="thisMonth">Este mes</SelectItem>
                                    <SelectItem value="lastMonth">Mes pasado</SelectItem>
                                    <SelectItem value="thisYear">Este año</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col gap-1">
                            <label htmlFor="items-per-page" className="text-xs font-medium text-muted-foreground">Registros:</label>
                            <Select value={itemsPerPage.toString()} onValueChange={(value) => onItemsPerPageChange(Number(value))}>
                                <SelectTrigger id="items-per-page" className="rounded-full w-full">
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
            </div>
        </>
    );
}
