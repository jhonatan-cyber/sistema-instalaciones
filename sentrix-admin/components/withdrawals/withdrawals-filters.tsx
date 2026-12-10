"use client";

import { Search, X, CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { User, Branch } from "@/lib/types";

interface WithdrawalsFiltersProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  userFilter: string;
  setUserFilter: (filter: string) => void;
  branchFilter: string;
  setBranchFilter: (filter: string) => void;
  dateFrom: Date | undefined;
  setDateFrom: (date: Date | undefined) => void;
  dateTo: Date | undefined;
  setDateTo: (date: Date | undefined) => void;
  itemsPerPage: number;
  setItemsPerPage: (items: number) => void;
  users: User[];
  branches: Branch[];
}

export function WithdrawalsFilters({
  searchQuery,
  setSearchQuery,
  userFilter,
  setUserFilter,
  branchFilter,
  setBranchFilter,
  dateFrom,
  setDateFrom,
  dateTo,
  setDateTo,
  itemsPerPage,
  setItemsPerPage,
  users,
  branches,
}: WithdrawalsFiltersProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex flex-col gap-4">
          {/* Búsqueda principal */}
          <div className="relative w-full">
            <label htmlFor="search-input" className="text-xs font-medium text-muted-foreground">Buscar:</label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por producto, razón..."
                className="pl-10 pr-10 rounded-full w-full"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Filtros */}
          <div className="grid w-full grid-cols-2 gap-3 md:grid-cols-2 xl:grid-cols-5">
            {/* Fecha desde */}
            <div className="flex flex-col gap-1 w-full">
              <label className="text-xs font-medium text-muted-foreground">Desde:</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal rounded-full h-9 px-3",
                      !dateFrom && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
                    {dateFrom ? format(dateFrom, "dd/MM/yyyy", { locale: es }) : "Fecha inicio"}
                    {dateFrom && (
                      <X
                        className="ml-auto h-3 w-3 shrink-0 opacity-50 hover:opacity-100"
                        onClick={(e) => { e.stopPropagation(); setDateFrom(undefined); }}
                      />
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFrom}
                    onSelect={setDateFrom}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Fecha hasta */}
            <div className="flex flex-col gap-1 w-full">
              <label className="text-xs font-medium text-muted-foreground">Hasta:</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal rounded-full h-9 px-3",
                      !dateTo && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
                    {dateTo ? format(dateTo, "dd/MM/yyyy", { locale: es }) : "Fecha fin"}
                    {dateTo && (
                      <X
                        className="ml-auto h-3 w-3 shrink-0 opacity-50 hover:opacity-100"
                        onClick={(e) => { e.stopPropagation(); setDateTo(undefined); }}
                      />
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateTo}
                    onSelect={setDateTo}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex flex-col gap-1 w-full col-span-2 md:col-span-1 xl:col-span-1">
              <label htmlFor="user-filter" className="text-xs font-medium text-muted-foreground">Usuario:</label>
              <Select value={userFilter} onValueChange={setUserFilter}>
                <SelectTrigger id="user-filter" className="rounded-full w-full">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.firstName} {user.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1 w-full col-span-2 md:col-span-1 xl:col-span-1">
              <label htmlFor="branch-filter" className="text-xs font-medium text-muted-foreground">Sucursal:</label>
              <Select value={branchFilter} onValueChange={setBranchFilter}>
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

            <div className="flex flex-col gap-1 w-full col-span-2 md:col-span-1 xl:col-span-1">
              <label htmlFor="items-per-page" className="text-xs font-medium text-muted-foreground">Registros:</label>
              <Select value={itemsPerPage.toString()} onValueChange={(value) => setItemsPerPage(Number(value))}>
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
  );
}
