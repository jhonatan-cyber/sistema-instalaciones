"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X } from "lucide-react";

interface SalesFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  paymentMethodFilter: string;
  onPaymentMethodFilterChange: (value: string) => void;
  dateFilter: string;
  onDateFilterChange: (value: string) => void;
  startDate: string;
  onStartDateChange: (value: string) => void;
  endDate: string;
  onEndDateChange: (value: string) => void;
  branchFilter: string;
  onBranchFilterChange: (value: string) => void;
  itemsPerPage: number;
  onItemsPerPageChange: (value: number) => void;
  branches: Array<{ id: string; name: string }>;
}

export function SalesFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  paymentMethodFilter,
  onPaymentMethodFilterChange,
  dateFilter,
  onDateFilterChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  branchFilter,
  onBranchFilterChange,
  itemsPerPage,
  onItemsPerPageChange,
  branches,
}: SalesFiltersProps) {
  const filterContent = (
    <div className="space-y-4">
      {/* Primera fila: Buscador - Siempre en su propia fila en desktop */}
      <div className="w-full">
        <label
          htmlFor="sales-search-input"
          className="text-xs font-medium text-muted-foreground"
        >
          Buscar:
        </label>
        <div className="relative mt-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="sales-search-input"
            name="search"
            autoComplete="off"
            inputMode="search"
            placeholder="Buscar por cliente o código…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 pr-10 rounded-full w-full"
            aria-label="Buscar ventas"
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

      {/* Segunda fila: Selects - Grid responsivo */}
      <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="sales-status-filter"
            className="text-xs font-medium text-muted-foreground"
          >
            Estado:
          </label>
          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger
              id="sales-status-filter"
              className="rounded-full w-full"
            >
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="completada">Completadas</SelectItem>
              <SelectItem value="pendiente">Pendientes</SelectItem>
              <SelectItem value="cancelada">Canceladas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="sales-payment-filter"
            className="text-xs font-medium text-muted-foreground"
          >
            Método:
          </label>
          <Select
            value={paymentMethodFilter}
            onValueChange={onPaymentMethodFilterChange}
          >
            <SelectTrigger
              id="sales-payment-filter"
              className="rounded-full w-full"
            >
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="efectivo">Efectivo</SelectItem>
              <SelectItem value="transferencia">Transferencia</SelectItem>
              <SelectItem value="tarjeta">Tarjeta</SelectItem>
              <SelectItem value="qr">QR</SelectItem>
              <SelectItem value="credito">Crédito</SelectItem>
              <SelectItem value="mixto">Mixto</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="sales-date-filter"
            className="text-xs font-medium text-muted-foreground"
          >
            Fecha:
          </label>
          <Select value={dateFilter} onValueChange={onDateFilterChange}>
            <SelectTrigger
              id="sales-date-filter"
              className="rounded-full w-full"
            >
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="today">Hoy</SelectItem>
              <SelectItem value="week">Esta semana</SelectItem>
              <SelectItem value="month">Este mes</SelectItem>
              <SelectItem value="previous-month">Mes anterior</SelectItem>
              <SelectItem value="year">Este año</SelectItem>
              <SelectItem value="custom">Personalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {dateFilter === "custom" && (
          <>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="sales-start-date"
                className="text-xs font-medium text-muted-foreground"
              >
                Desde:
              </label>
              <Input
                id="sales-start-date"
                name="startDate"
                type="date"
                autoComplete="off"
                value={startDate}
                onChange={(e) => onStartDateChange(e.target.value)}
                className="rounded-full w-full h-10"
                aria-invalid={!!(startDate && endDate && endDate < startDate)}
                aria-describedby={startDate && endDate && endDate < startDate ? "sales-date-error" : undefined}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="sales-end-date"
                className="text-xs font-medium text-muted-foreground"
              >
                Hasta:
              </label>
              <Input
                id="sales-end-date"
                name="endDate"
                type="date"
                autoComplete="off"
                value={endDate}
                onChange={(e) => onEndDateChange(e.target.value)}
                className="rounded-full w-full h-10"
                aria-invalid={!!(startDate && endDate && endDate < startDate)}
                aria-describedby={startDate && endDate && endDate < startDate ? "sales-date-error" : undefined}
              />
            </div>
            {startDate && endDate && endDate < startDate && (
              <p id="sales-date-error" className="col-span-2 text-xs text-destructive" role="alert">
                La fecha final no puede ser anterior a la inicial
              </p>
            )}
          </>
        )}

        <div className="flex flex-col gap-1">
          <label
            htmlFor="sales-branch-filter"
            className="text-xs font-medium text-muted-foreground"
          >
            Sucursal:
          </label>
          <Select value={branchFilter} onValueChange={onBranchFilterChange}>
            <SelectTrigger
              id="sales-branch-filter"
              className="rounded-full w-full"
            >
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
          <label
            htmlFor="sales-items-filter"
            className="text-xs font-medium text-muted-foreground"
          >
            Registros:
          </label>
          <Select
            value={itemsPerPage.toString()}
            onValueChange={(value) => onItemsPerPageChange(Number(value))}
          >
            <SelectTrigger
              id="sales-items-filter"
              className="rounded-full w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10 por página</SelectItem>
              <SelectItem value="25">25 por página</SelectItem>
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
