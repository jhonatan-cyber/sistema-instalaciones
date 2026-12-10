"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ExpensesFiltersProps {
    search: string;
    onSearchChange: (value: string) => void;
    categoryFilter: string;
    onCategoryFilterChange: (value: string) => void;
    dateFilter: string;
    onDateFilterChange: (value: string) => void;
    itemsPerPage: number;
    onItemsPerPageChange: (value: number) => void;
    categories: string[];
}

export function ExpensesFilters({
    search,
    onSearchChange,
    categoryFilter,
    onCategoryFilterChange,
    dateFilter,
    onDateFilterChange,
    itemsPerPage,
    onItemsPerPageChange,
    categories,
}: ExpensesFiltersProps) {
    return (
        <div className="md:rounded-lg md:border md:bg-card md:text-card-foreground md:shadow-sm">
            <div className="p-0 md:p-4">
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
                                placeholder="Buscar por descripción, categoría..."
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
                            <label htmlFor="category-filter" className="text-xs font-medium text-muted-foreground">Categoría:</label>
                            <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
                                <SelectTrigger id="category-filter" className="rounded-full w-full">
                                    <SelectValue placeholder="Todas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todas</SelectItem>
                                    {categories?.map((category) => (
                                        <SelectItem key={category} value={category}>
                                            {category}
                                        </SelectItem>
                                    )) || []}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex flex-col gap-1 min-w-[140px]">
                            <label htmlFor="date-filter" className="text-xs font-medium text-muted-foreground">Período:</label>
                            <Select value={dateFilter} onValueChange={onDateFilterChange}>
                                <SelectTrigger id="date-filter" className="rounded-full w-full">
                                    <SelectValue placeholder="Todos" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos</SelectItem>
                                    <SelectItem value="today">Hoy</SelectItem>
                                    <SelectItem value="week">Última semana</SelectItem>
                                    <SelectItem value="month">Este mes</SelectItem>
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
            </div>
        </div>
    );
}
