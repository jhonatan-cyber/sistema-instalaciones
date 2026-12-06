import { ProductsStats } from "@/components/inventory/products-stats";
import { ProductsFilters } from "@/components/inventory/products-filters";
import { ProductsTable } from "@/components/inventory/products-table-managed";
import { ProductsCards } from "@/components/inventory/products-cards";
import { UsersPagination } from "@/components/users/users-pagination";
import { CategoryCard } from "@/components/categories/category-card";
import { SimpleFilters } from "@/components/ui/simple-filters";
import { Skeleton } from "@/components/ui/skeleton";
import type { Category, Supplier, Branch, Product, Brand } from "@/lib/types";
import { useState } from "react";
import { useDebounce } from "@/hooks/use-debounce";
import { CategoryProductSearch } from "./category-product-search";

interface InventoryContentProps {
  view: "categories" | "products";
  layout: "table" | "cards";
  refreshKey?: number;
  categories: Category[];
  selectedCategory: Category | null;
  suppliers: Supplier[];
  brands: Brand[];
  branches: Branch[];
  branchFilter: string;
  products: Product[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  categoryFilter: string;
  subcategoryFilter: string;
  supplierFilter: string;
  brandFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    active: number;
    lowStock: number;
    inventoryValue: number;
    potentialProfit: number;
  };
  onSearchChange: (value: string) => void;
  onCategoryFilterChange: (value: string) => void;
  onSubcategoryFilterChange: (value: string) => void;
  onSupplierFilterChange: (value: string) => void;
  onBrandFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onBranchFilterChange: (value: string) => void;
  onCategorySelect: (category: Category | null) => void;
  onEdit: (product: Product) => void;
  onViewDetail: (product: Product) => void;
  onViewKardex?: (product: Product) => void;
  onDelete: (product: Product) => void;
  onToggleActive: (product: Product, active: boolean, branchId?: string | null) => void;
  onStockEntry?: (product: Product, branchId?: string) => void;
  onLayoutChange: (layout: "table" | "cards") => void;
  canEdit: boolean;
  canDelete: boolean;
  canToggleStatus: boolean;
}

export function InventoryContent({
  view,
  layout,
  refreshKey = 0,
  categories,
  selectedCategory,
  suppliers,
  brands,
  branches,
  branchFilter,
  products,
  isLoading,
  emptyMessage,
  search,
  categoryFilter,
  subcategoryFilter,
  supplierFilter,
  brandFilter,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  onSearchChange,
  onCategoryFilterChange,
  onSubcategoryFilterChange,
  onSupplierFilterChange,
  onBrandFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onBranchFilterChange,
  onCategorySelect,
  onEdit,
  onViewDetail,
  onViewKardex,
  onDelete,
  onToggleActive,
  onStockEntry,
  onLayoutChange,
  canEdit,
  canDelete,
  canToggleStatus,
}: InventoryContentProps) {
  const [categorySearch, setCategorySearch] = useState("");
  const normalizedSearch = categorySearch.trim();
  const debouncedSearch = useDebounce(normalizedSearch, 300);
  const [categoryItemsPerPage, setCategoryItemsPerPage] = useState(12);
  const [categoryPage, setCategoryPage] = useState(1);

  // Filtrar categorías por búsqueda
  const filteredCategories = categories.filter(
    (category) =>
      category.name.toLowerCase().includes(categorySearch.toLowerCase()) ||
      (category.description &&
        category.description
          .toLowerCase()
          .includes(categorySearch.toLowerCase())),
  );

  // Paginar categorías
  const paginatedCategories = filteredCategories.slice(
    (categoryPage - 1) * categoryItemsPerPage,
    categoryPage * categoryItemsPerPage
  );

  const categoryTotalPages = Math.ceil(filteredCategories.length / categoryItemsPerPage);

  return (
    <>
      {view === "categories" ? (
        <>
          {/* Filtros simples de categorías con botón IA integrado */}
          <SimpleFilters
            search={categorySearch}
            onSearchChange={(value: string) => {
              setCategorySearch(value);
              setCategoryPage(1);
            }}
            itemsPerPage={categoryItemsPerPage}
            onItemsPerPageChange={(value: number) => {
              setCategoryItemsPerPage(value);
              setCategoryPage(1);
            }}
            searchPlaceholder="Buscar categorías o productos..."
          />

          {/* Grid de categorías */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-5">
            {isLoading ? (
              Array.from({ length: categoryItemsPerPage }).map((_, i) => (
                <div key={i} className="rounded-xl border-2 bg-white dark:bg-slate-900 dark:border-slate-700 p-4 space-y-4">
                  {/* Header: icono + título */}
                  <div className="flex items-start gap-3">
                    <Skeleton className="h-12 w-12 rounded-lg shrink-0" />
                    <div className="flex-1 space-y-2 pt-1">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                  {/* Badge */}
                  <Skeleton className="h-5 w-16 rounded-full" />
                  {/* Footer: contador */}
                  <div className="flex items-center justify-between pt-2 border-t dark:border-slate-700">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-6 w-8" />
                  </div>
                </div>
              ))
            ) : paginatedCategories.length === 0 ? (
              <div className="col-span-full text-center py-8">
                <p className="text-muted-foreground">
                  {categorySearch
                    ? "No se encontraron categorías que coincidan con la búsqueda"
                    : "No hay categorías disponibles"
                  }
                </p>
              </div>
            ) : (
              paginatedCategories.map((category) => (
                <CategoryCard
                  key={category.id}
                  category={category}
                  onClick={() => onCategorySelect(category)}
                />
              ))
            )}
          </div>

          {/* Paginación de categorías */}
          {categoryTotalPages > 1 && (
            <UsersPagination
              currentPage={categoryPage}
              totalPages={categoryTotalPages}
              setCurrentPage={setCategoryPage}
            />
          )}
          {normalizedSearch && (
            <div className="mt-6">
              {normalizedSearch !== debouncedSearch ? (
                <p className="text-sm text-muted-foreground">
                  Buscando productos...
                </p>
              ) : (
                <CategoryProductSearch
                  key={`${debouncedSearch}:${branchFilter}`}
                  search={debouncedSearch}
                  branchId={branchFilter}
                  refreshKey={refreshKey}
                  onViewDetail={onViewDetail}
                />
              )}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Estadísticas - Solo en vista de productos */}
          <div>
            <ProductsStats
              total={stats.total}
              active={stats.active}
              lowStock={stats.lowStock}
              inventoryValue={stats.inventoryValue}
              potentialProfit={stats.potentialProfit}
              isLoading={isLoading}
            />
          </div>

          {/* Filtros - Solo en vista de productos */}
          <ProductsFilters
            search={search}
            onSearchChange={onSearchChange}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={onCategoryFilterChange}
            subcategoryFilter={subcategoryFilter}
            onSubcategoryFilterChange={onSubcategoryFilterChange}
            supplierFilter={supplierFilter}
            onSupplierFilterChange={onSupplierFilterChange}
            brandFilter={brandFilter}
            onBrandFilterChange={onBrandFilterChange}
            branchFilter={branchFilter}
            onBranchFilterChange={onBranchFilterChange}
            brands={brands}
            branches={branches}
            isAdmin={true}
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={onItemsPerPageChange}
            categories={categories}
            activeCategory={selectedCategory}
            suppliers={suppliers}
            showCategorySelector={!selectedCategory}
            layout={layout}
            onLayoutChange={onLayoutChange}
          />

          {/* Contenido de productos */}
          {layout === "table" ? (
            <>
              <div className="hidden md:block">
                <ProductsTable
                  products={products}
                  isLoading={isLoading}
                  emptyMessage={emptyMessage}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onToggleActive={onToggleActive}
                  onViewDetails={onViewDetail}
                  onViewKardex={onViewKardex}
                  onStockEntry={onStockEntry}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  canToggleStatus={canToggleStatus}
                />
              </div>
              <div className="md:hidden">
                <ProductsCards
                  products={products}
                  isLoading={isLoading}
                  emptyMessage={emptyMessage}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onToggleActive={onToggleActive}
                  onViewDetails={onViewDetail}
                  onStockEntry={onStockEntry}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  canToggleStatus={canToggleStatus}
                />
              </div>
            </>
          ) : (
            <ProductsCards
              products={products}
                  isLoading={isLoading}
                  emptyMessage={emptyMessage}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onToggleActive={onToggleActive}
                  onViewDetails={onViewDetail}
                  onViewKardex={onViewKardex}
                  onStockEntry={onStockEntry}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  canToggleStatus={canToggleStatus}
            />
          )}

          {/* Paginación de productos */}
          {totalPages > 1 && (
            <UsersPagination
              currentPage={currentPage}
              totalPages={totalPages}
              setCurrentPage={onPageChange}
            />
          )}
        </>
      )}
    </>
  );
}
