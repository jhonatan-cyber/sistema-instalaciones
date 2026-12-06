import { CategoriesStats } from "@/components/categories/categories-stats";
import { CategoriesFilters } from "@/components/categories/categories-filters";
import { CategoriesGridView } from "@/components/categories/categories-grid-view";
import { UsersPagination } from "@/components/users/users-pagination";
import type { Category } from "@/lib/types";

interface CategoriesContentProps {
  categories: Category[];
  paginatedCategories: Category[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  statusFilter: string;
  subcategoriesFilter?: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    active: number;
    inactive: number;
    totalProducts: number;
  };
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onSubcategoriesFilterChange?: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onCategoryClick?: (category: Category) => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  onToggleActive: (category: Category, active: boolean) => void;
  onAddSubcategory?: (category: Category) => void;
  onEditSubcategory?: (subcategory: Category) => void;
  onDeleteSubcategory?: (subcategory: Category) => void;
  canEdit: boolean;
  canDelete: boolean;
  canToggleStatus: boolean;
}

export function CategoriesContent({
  categories,
  paginatedCategories,
  isLoading,
  emptyMessage,
  search,
  statusFilter,
  subcategoriesFilter = "all",
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  onSearchChange,
  onStatusFilterChange,
  onSubcategoriesFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onCategoryClick,
  onEdit,
  onDelete,
  onToggleActive,
  onAddSubcategory,
  onEditSubcategory,
  onDeleteSubcategory,
  canEdit,
  canDelete,
  canToggleStatus,
}: CategoriesContentProps) {
  return (
    <>
      {/* Estadísticas - Oculto en móvil */}
      <div className="hidden md:block">
        <CategoriesStats
          total={stats.total}
          withDescription={stats.totalProducts || 0}
          active={stats.active}
          inactive={stats.inactive}
        />
      </div>

      <CategoriesFilters
        search={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
        subcategoriesFilter={subcategoriesFilter}
        onSubcategoriesFilterChange={onSubcategoriesFilterChange}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
      />

      <CategoriesGridView
        categories={paginatedCategories}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        onCategoryClick={onCategoryClick}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleActive={onToggleActive}
        onAddSubcategory={onAddSubcategory}
        onEditSubcategory={onEditSubcategory}
        onDeleteSubcategory={onDeleteSubcategory}
      />

      <UsersPagination
        currentPage={currentPage}
        totalPages={totalPages}
        setCurrentPage={onPageChange}
      />
    </>
  );
}
