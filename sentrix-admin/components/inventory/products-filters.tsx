"use client";

import { useEffect, useRef, useState } from "react";
import { LayoutGrid, Search, Table2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Brand, Branch, Category, Supplier } from "@/lib/types";

interface ProductsFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
  subcategoryFilter?: string;
  onSubcategoryFilterChange?: (value: string) => void;
  supplierFilter: string;
  onSupplierFilterChange: (value: string) => void;
  brandFilter?: string;
  onBrandFilterChange?: (value: string) => void;
  branchFilter?: string;
  onBranchFilterChange?: (value: string) => void;
  brands?: Brand[];
  branches?: Branch[];
  isAdmin?: boolean;
  itemsPerPage: number;
  onItemsPerPageChange: (value: number) => void;
  categories: Category[];
  activeCategory?: Category | null;
  suppliers: Supplier[];
  showCategorySelector?: boolean;
  layout?: "table" | "cards";
  onLayoutChange?: (layout: "table" | "cards") => void;
}

export function ProductsFilters({
  search,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  subcategoryFilter,
  onSubcategoryFilterChange,
  supplierFilter,
  onSupplierFilterChange,
  brandFilter = "all",
  onBrandFilterChange,
  branchFilter = "all",
  onBranchFilterChange,
  brands = [],
  branches = [],
  isAdmin = false,
  itemsPerPage,
  onItemsPerPageChange,
  suppliers,
  categories,
  activeCategory,
  showCategorySelector,
  layout,
  onLayoutChange,
}: ProductsFiltersProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const handleInputChange = (value: string) => {
    setLocalSearch(value);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (value === "") {
      onSearchChange(value);
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      onSearchChange(value);
    }, 300);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") {
      return;
    }

    event.preventDefault();

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    onSearchChange(localSearch);

    searchInputRef.current?.blur();
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  };

  const clearSearch = () => {
    setLocalSearch("");
    onSearchChange("");
  };

  const layoutToggle = layout && onLayoutChange && (
    <div className="flex flex-col gap-1 min-w-[120px]">
      <span className="text-xs font-medium text-muted-foreground">Vista:</span>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={layout === "table" ? "default" : "outline"}
          onClick={() => onLayoutChange("table")}
          className="rounded-full flex-1"
          title="Vista de tabla"
          aria-label="Mostrar productos en tabla"
        >
          <Table2 className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="sm"
          variant={layout === "cards" ? "default" : "outline"}
          onClick={() => onLayoutChange("cards")}
          className="rounded-full flex-1"
          title="Vista de tarjetas"
          aria-label="Mostrar productos en tarjetas"
        >
          <LayoutGrid className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );

  // Derivar subcategorías según la categoría seleccionada (desde dropdown o desde card)
  const selectedParentCategory =
    categoryFilter && categoryFilter !== "all"
      ? categories.find((c) => c.id === categoryFilter)
      : activeCategory ?? null;

  const availableSubcategories = selectedParentCategory?.children ?? [];

  const filtersContent = (isMobile: boolean) => {
    const suffix = isMobile ? "-mobile" : "";

    return (
      <div className="flex flex-col gap-4 w-full">
        {/* Línea 1: Buscador Solo */}
        <div className="relative w-full">
          <label
            htmlFor={`products-search-input${suffix}`}
            className="text-xs font-medium text-muted-foreground"
          >
            Buscar:
          </label>
          <div className="relative mt-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={isMobile ? undefined : searchInputRef}
              id={`products-search-input${suffix}`}
              value={localSearch}
              onChange={(event) => handleInputChange(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Buscar por código, nombre o marca…"
              name={`products-search${suffix}`}
              className="pl-10 pr-10 rounded-full w-full"
              autoComplete="off"
            />
            {localSearch && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Línea 2: Resto de Filtros y Selector de Vista */}
        <div className="flex flex-wrap md:flex-nowrap items-end gap-3 w-full overflow-x-auto pb-1 md:pb-0">
          
          {/* Selector de Categoría (solo cuando no hay categoría seleccionada desde el grid) */}
          {showCategorySelector && (
            <div className="flex flex-col gap-1 min-w-[160px]">
              <label
                htmlFor={`products-category-filter${suffix}`}
                className="text-xs font-medium text-muted-foreground"
              >
                Categoría:
              </label>
              <Select value={categoryFilter} onValueChange={onCategoryFilterChange}>
                <SelectTrigger id={`products-category-filter${suffix}`} className="rounded-full w-full">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Selector de Subcategoría (cuando hay subcategorías disponibles) */}
          {availableSubcategories.length > 0 && (
            <div className="flex flex-col gap-1 min-w-[160px]">
              <label
                htmlFor={`products-subcategory-filter${suffix}`}
                className="text-xs font-medium text-muted-foreground"
              >
                Subcategoría:
              </label>
              <Select
                value={subcategoryFilter ?? "all"}
                onValueChange={(value) => onSubcategoryFilterChange?.(value)}
              >
                <SelectTrigger id={`products-subcategory-filter${suffix}`} className="rounded-full w-full">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {availableSubcategories.map((sub) => (
                    <SelectItem key={sub.id} value={sub.id}>
                      {sub.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-1 min-w-[140px]">
            <label
              htmlFor={`products-supplier-filter${suffix}`}
              className="text-xs font-medium text-muted-foreground"
            >
              Proveedor:
            </label>
            <Select value={supplierFilter} onValueChange={onSupplierFilterChange}>
              <SelectTrigger id={`products-supplier-filter${suffix}`} className="rounded-full w-full">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {onBrandFilterChange && brands.length > 0 && (
            <div className="flex flex-col gap-1 min-w-[140px]">
              <label
                htmlFor={`products-brand-filter${suffix}`}
                className="text-xs font-medium text-muted-foreground"
              >
                Marca:
              </label>
              <Select value={brandFilter} onValueChange={onBrandFilterChange}>
                <SelectTrigger id={`products-brand-filter${suffix}`} className="rounded-full w-full">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {brands.map((brand) => (
                    <SelectItem key={brand.id} value={brand.id}>
                      {brand.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {isAdmin && branches.length > 0 && onBranchFilterChange && (
            <div className="flex flex-col gap-1 min-w-[140px]">
              <label
                htmlFor={`products-branch-filter${suffix}`}
                className="text-xs font-medium text-muted-foreground"
              >
                Sucursal:
              </label>
              <Select value={branchFilter} onValueChange={onBranchFilterChange}>
                <SelectTrigger id={`products-branch-filter${suffix}`} className="rounded-full w-full">
                  <SelectValue placeholder="Seleccionar sucursal" />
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
          )}


          <div className="flex flex-col gap-1 min-w-[120px]">
            <label
              htmlFor={`products-items-per-page${suffix}`}
              className="text-xs font-medium text-muted-foreground"
            >
              Registros:
            </label>
            <Select
              value={itemsPerPage.toString()}
              onValueChange={(value) => onItemsPerPageChange(Number(value))}
            >
              <SelectTrigger id={`products-items-per-page${suffix}`} className="rounded-full h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5 por pagina</SelectItem>
                <SelectItem value="10">10 por pagina</SelectItem>
                <SelectItem value="20">20 por pagina</SelectItem>
                <SelectItem value="50">50 por pagina</SelectItem>
                <SelectItem value="100">100 por pagina</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {layoutToggle}
        </div>
      </div>
    );
  };

  return (
    <>
      <Card className="hidden md:block">
        <CardContent className="p-4">{filtersContent(false)}</CardContent>
      </Card>

      <div className="md:hidden p-4">{filtersContent(true)}</div>
    </>
  );
}

