import { SuppliersStats } from "@/components/suppliers/suppliers-stats";
import { SuppliersFilters } from "@/components/suppliers/suppliers-filters";
import { SuppliersTable } from "@/components/suppliers/suppliers-table";
import { SuppliersMobileView } from "@/components/suppliers/suppliers-mobile-view";
import { SuppliersPagination } from "@/components/suppliers/suppliers-pagination";
import type { Supplier } from "@/lib/types";

interface SuppliersContentProps {
  suppliers: Supplier[];
  paginatedSuppliers: Supplier[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  statusFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    active: number;
    inactive: number;
    totalPurchases: number;
  };
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  onToggleActive: (supplier: Supplier, active: boolean) => void;
  onViewDetails: (supplier: Supplier) => void;
  canEdit: boolean;
  canDelete: boolean;
  canToggleStatus: boolean;
  canViewDetails: boolean;
}

export function SuppliersContent({
  paginatedSuppliers,
  isLoading,
  emptyMessage,
  search,
  statusFilter,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  onSearchChange,
  onStatusFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onEdit,
  onDelete,
  onToggleActive,
  onViewDetails,
  canEdit,
  canDelete,
  canToggleStatus,
  canViewDetails,
}: SuppliersContentProps) {
  // Wrapper para onToggleActive para que coincida con la firma esperada por los componentes
  const handleToggleSupplierActive = (supplier: Supplier) => {
    const nextActive = !supplier.active
    onToggleActive(supplier, nextActive)
  }

  return (
    <>
      {/* Estadísticas - Oculto solo en móvil pequeño */}
      <div className="hidden sm:block">
        <SuppliersStats
          total={stats.total}
          active={stats.active}
          inactive={stats.inactive}
          totalPurchases={stats.totalPurchases}
        />
      </div>

      <SuppliersFilters
        search={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
      />

      {/* Vista de escritorio - Solo desktop */}
      <div className="hidden xl:block">
        <SuppliersTable
          suppliers={paginatedSuppliers}
          isLoading={isLoading}
        emptyMessage={emptyMessage}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleActive={handleToggleSupplierActive}
        onViewDetails={onViewDetails}
        canEdit={canEdit}
        canDelete={canDelete}
        canToggleStatus={canToggleStatus}
        canViewDetails={canViewDetails}
      />
      </div>

      {/* Vista de cards - Móvil y tablet */}
      <div className="xl:hidden">
        <SuppliersMobileView
          suppliers={paginatedSuppliers}
          isLoading={isLoading}
          emptyMessage={emptyMessage}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleActive={handleToggleSupplierActive}
          onViewDetails={onViewDetails}
          canEdit={canEdit}
          canDelete={canDelete}
          canToggleStatus={canToggleStatus}
          canViewDetails={canViewDetails}
        />
      </div>

      <SuppliersPagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </>
  );
}
