"use client";

import { Search, Calendar, Filter, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

interface QuotationsFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  dateFilter: string;
  onDateFilterChange: (value: string) => void;
  branchFilter: string;
  onBranchFilterChange: (value: string) => void;
  branches: Array<{ id: string; name: string }>;
  itemsPerPage: number;
  onItemsPerPageChange: (value: number) => void;
}

export function QuotationsFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  dateFilter,
  onDateFilterChange,
  branchFilter,
  onBranchFilterChange,
  branches,
  itemsPerPage,
  onItemsPerPageChange,
}: QuotationsFiltersProps) {
  const filterContent = (
    <div className="space-y-4">
      {/* Primera fila: Buscador */}
      <div className="w-full">
        <label htmlFor="search-input" className="text-xs font-medium text-muted-foreground">Buscar:</label>
        <div className="relative mt-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="search-input"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por cliente, vendedor o código..."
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

      {/* Segunda fila: Filtros en grid responsivo */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="status-filter" className="text-xs font-medium text-muted-foreground">Estado:</label>
          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger id="status-filter" className="rounded-full w-full">
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="activa">Activas</SelectItem>
              <SelectItem value="vencida">Vencidas</SelectItem>
              <SelectItem value="convertida">Convertidas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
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
              <SelectItem value="expired">Vencidas</SelectItem>
              <SelectItem value="expiringSoon">Por vencer</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="branch-filter" className="text-xs font-medium text-muted-foreground">Sucursal:</label>
          <Select value={branchFilter} onValueChange={onBranchFilterChange}>
            <SelectTrigger id="branch-filter" className="rounded-full w-full">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.name}
                </SelectItem>
              ))}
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
  );

  return (
    <>
      {/* En móvil: sin Card */}
      <div className="md:hidden">
        <div className="p-4">
          {filterContent}
        </div>
      </div>
      {/* En escritorio: con Card */}
      <div className="hidden md:block">
        <Card>
          <CardContent className="p-4">
            {filterContent}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

