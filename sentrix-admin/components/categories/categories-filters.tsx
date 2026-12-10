"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface CategoriesFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  itemsPerPage: number;
  onItemsPerPageChange: (value: number) => void;
  subcategoriesFilter?: string;
  onSubcategoriesFilterChange?: (value: string) => void;
}

export function CategoriesFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  itemsPerPage,
  onItemsPerPageChange,
  subcategoriesFilter = "all",
  onSubcategoriesFilterChange,
}: CategoriesFiltersProps) {
  return (
    <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center w-full">
      {/* Búsqueda principal */}
      <div className="relative flex-1 w-full">
        <label htmlFor="categories-search-input" className="text-xs font-medium text-muted-foreground">Buscar:</label>
        <div className="relative mt-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="categories-search-input"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por nombre o descripción..."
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
      <div className="flex flex-row items-end gap-3 w-full lg:w-auto">
        {onSubcategoriesFilterChange && (
          <div className="flex flex-col gap-1 flex-1 sm:min-w-[180px] sm:flex-initial">
            <label htmlFor="categories-subcategories-filter" className="text-xs font-medium text-muted-foreground">Ver:</label>
            <Select value={subcategoriesFilter} onValueChange={onSubcategoriesFilterChange}>
              <SelectTrigger id="categories-subcategories-filter" className="rounded-full w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="parents">Solo categorías</SelectItem>
                <SelectItem value="with-subcategories">Con subcategorías</SelectItem>
                <SelectItem value="flattened">Todas (expandidas)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex flex-col gap-1 flex-1 sm:min-w-[140px] sm:flex-initial">
          <label htmlFor="categories-status-filter" className="text-xs font-medium text-muted-foreground">Estado:</label>
          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger id="categories-status-filter" className="rounded-full w-full">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="active">Activas</SelectItem>
              <SelectItem value="inactive">Inactivas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1 flex-1 sm:min-w-[120px] sm:flex-initial">
          <label htmlFor="categories-items-per-page" className="text-xs font-medium text-muted-foreground">Registros:</label>
          <Select value={itemsPerPage.toString()} onValueChange={(value) => onItemsPerPageChange(Number(value))}>
            <SelectTrigger id="categories-items-per-page" className="rounded-full w-full">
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
  );
}
