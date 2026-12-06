"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import type { User } from "@/lib/types";

interface AttendanceFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  dateFilter: string;
  onDateFilterChange: (value: string) => void;
  itemsPerPage: number;
  onItemsPerPageChange: (value: number) => void;
  userFilter?: string;
  onUserFilterChange?: (value: string) => void;
  users?: User[];
  isAdmin?: boolean;
}

export function AttendanceFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  dateFilter,
  onDateFilterChange,
  itemsPerPage,
  onItemsPerPageChange,
  userFilter = "all",
  onUserFilterChange,
  users = [],
  isAdmin = false,
}: AttendanceFiltersProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* Búsqueda principal */}
      <div className="relative w-full">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="search-input"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={isAdmin ? "Buscar empleado..." : "Buscar registros..."}
          className="pl-9 pr-9 rounded-xl border-border/40 focus-visible:ring-primary/20 bg-background"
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

      {/* Grid de Filtros */}
      <div className="grid grid-cols-2 lg:flex lg:flex-row gap-3">
        {/* Empleado: Ocupa todo el ancho en móvil si es admin */}
        {isAdmin && users.length > 0 && onUserFilterChange && (
          <div className="flex flex-col gap-1.5 col-span-2 lg:flex-1 lg:min-w-[180px]">
            <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">Empleado</span>
            <Select value={userFilter} onValueChange={onUserFilterChange}>
              <SelectTrigger id="user-filter" className="rounded-xl border-border/40 h-10 bg-background w-full">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los empleados</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.firstName} {user.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Estado: Fila de dos */}
        <div className="flex flex-col gap-1.5 col-span-1 lg:flex-1">
          <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">Estado</span>
          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger id="status-filter" className="rounded-xl border-border/40 h-10 bg-background w-full">
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="present">Presentes</SelectItem>
              <SelectItem value="absent">Ausentes</SelectItem>
              <SelectItem value="late">Tardanzas</SelectItem>
              <SelectItem value="permission">Permisos</SelectItem>
              <SelectItem value="sick_leave">Licencia Médica</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Registros: Fila de dos */}
        <div className="flex flex-col gap-1.5 col-span-1 lg:flex-1 lg:min-w-[120px]">
          <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">Mostrar</span>
          <Select value={itemsPerPage.toString()} onValueChange={(value) => onItemsPerPageChange(Number(value))}>
            <SelectTrigger id="items-per-page" className="rounded-xl border-border/40 h-10 bg-background w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5 registros</SelectItem>
              <SelectItem value="10">10 registros</SelectItem>
              <SelectItem value="20">20 registros</SelectItem>
              <SelectItem value="50">50 registros</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Fecha: Todo el ancho en móvil */}
        <div className="flex flex-col gap-1.5 col-span-2 lg:flex-1 lg:min-w-[160px]">
          <span className="text-[10px] font-bold text-muted-foreground/80 uppercase px-1">Rango de Fecha</span>
          <Select value={dateFilter} onValueChange={onDateFilterChange}>
            <SelectTrigger id="date-filter" className="rounded-xl border-border/40 h-10 bg-background w-full">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="today">Hoy</SelectItem>
              <SelectItem value="yesterday">Ayer</SelectItem>
              <SelectItem value="thisWeek">Esta semana</SelectItem>
              <SelectItem value="thisMonth">Este mes</SelectItem>
              <SelectItem value="lastMonth">Mes pasado</SelectItem>
              <SelectItem value="thisYear">Este año</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

