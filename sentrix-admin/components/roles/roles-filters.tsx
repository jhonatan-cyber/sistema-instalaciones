"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

interface RolesFiltersProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  statusFilter: string;
  setStatusFilter: (filter: string) => void;
  itemsPerPage: number;
  setItemsPerPage: (items: number) => void;
}

export function RolesFilters({
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  itemsPerPage,
  setItemsPerPage,
}: RolesFiltersProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          {/* Buscador - fila completa en móvil, flex-1 en desktop */}
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Buscar por nombre o descripción..."
          />

          {/* Filtros en fila de dos para móvil, en línea para desktop */}
          <div className="grid grid-cols-2 gap-4 lg:flex lg:gap-4 lg:flex-shrink-0">
            <StatusFilter
              value={statusFilter}
              onChange={setStatusFilter}
            />

            <ItemsPerPageFilter
              value={itemsPerPage}
              onChange={setItemsPerPage}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative w-full lg:flex-1">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="pl-10 pr-10 rounded-full w-full"
        />
        {value && (
          <button
            aria-label="Limpiar búsqueda"
            onClick={() => onChange("")}
            className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}

function StatusFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="w-full lg:w-48">
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="rounded-full w-full">
          <SelectValue placeholder="Estado" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos los estados</SelectItem>
          <SelectItem value="active">Activos</SelectItem>
          <SelectItem value="inactive">Inactivos</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function ItemsPerPageFilter({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="w-full lg:w-32">
      <Select value={value.toString()} onValueChange={(val) => onChange(Number(val))}>
        <SelectTrigger className="rounded-full w-full">
          <SelectValue placeholder="Items" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="5">5 items</SelectItem>
          <SelectItem value="10">10 items</SelectItem>
          <SelectItem value="20">20 items</SelectItem>
          <SelectItem value="50">50 items</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
