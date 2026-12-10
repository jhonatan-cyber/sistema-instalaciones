"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

interface SimpleFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  itemsPerPage: number;
  onItemsPerPageChange: (value: number) => void;
  searchPlaceholder?: string;
}

export function SimpleFilters({
  search,
  onSearchChange,
  itemsPerPage,
  onItemsPerPageChange,
  searchPlaceholder = "Buscar...",
}: SimpleFiltersProps) {
  return (
    <>
      <div className="md:hidden flex flex-col gap-4 items-start w-full">
        <div className="relative flex-1 w-full">
          <label htmlFor="simple-search-input-mobile" className="text-xs font-medium text-muted-foreground">Buscar:</label>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="simple-search-input-mobile"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-10 pr-10 rounded-full w-full"
            />
            {search && (
              <button
                onClick={() => onSearchChange("")}
                className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Limpiar busqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-1 w-full">
          <label htmlFor="simple-items-per-page-mobile" className="text-xs font-medium text-muted-foreground">Registros:</label>
          <Select value={itemsPerPage.toString()} onValueChange={(value) => onItemsPerPageChange(Number(value))}>
            <SelectTrigger id="simple-items-per-page-mobile" className="rounded-full w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5 por pagina</SelectItem>
              <SelectItem value="10">10 por pagina</SelectItem>
              <SelectItem value="12">12 por pagina</SelectItem>
              <SelectItem value="20">20 por pagina</SelectItem>
              <SelectItem value="50">50 por pagina</SelectItem>
              <SelectItem value="100">100 por pagina</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="hidden md:block">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4 items-end">
            <div className="relative flex-1 w-full lg:w-auto">
              <label htmlFor="simple-search-input" className="text-xs font-medium text-muted-foreground">Buscar:</label>
              <div className="relative mt-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="simple-search-input"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="pl-10 pr-10 rounded-full w-full"
                />
                {search && (
                  <button
                    onClick={() => onSearchChange("")}
                    className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    aria-label="Limpiar busqueda"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1 min-w-[120px]">
              <label htmlFor="simple-items-per-page" className="text-xs font-medium text-muted-foreground">Registros:</label>
              <Select value={itemsPerPage.toString()} onValueChange={(value) => onItemsPerPageChange(Number(value))}>
                <SelectTrigger id="simple-items-per-page" className="rounded-full w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 por pagina</SelectItem>
                  <SelectItem value="10">10 por pagina</SelectItem>
                  <SelectItem value="12">12 por pagina</SelectItem>
                  <SelectItem value="20">20 por pagina</SelectItem>
                  <SelectItem value="50">50 por pagina</SelectItem>
                  <SelectItem value="100">100 por pagina</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
