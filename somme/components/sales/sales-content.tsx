import { SalesStats } from "@/components/sales/sales-stats";
import { SalesFilters } from "@/components/sales/sales-filters";
import { SalesTable } from "@/components/sales/sales-table";
import { SalesMobileView } from "@/components/sales/sales-mobile-view";
import { SalesPagination } from "@/components/sales/sales-pagination";
import { useViewport } from "@/hooks/use-viewport";
import type { Sale } from "@/lib/types";

interface SalesContentProps {
  sales: Sale[];
  branches: Array<{ id: string; name: string }>;
  paginatedSales: Sale[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  statusFilter: string;
  paymentMethodFilter: string;
  dateFilter: string;
  startDate: string;
  endDate: string;
  branchFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    pending: number;
    completed: number;
    cancelled: number;
    totalAmount: number;
    completedAmount: number;
    cancelledAmount: number;
  };
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onPaymentMethodFilterChange: (value: string) => void;
  onDateFilterChange: (value: string) => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onBranchFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (sale: Sale) => void;
  onView: (sale: Sale) => void;
  onDelete: (sale: Sale) => void;
  onCancel: (sale: Sale) => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
  canToggleStatus: boolean;
}

export function SalesContent({
  sales,
  branches,
  paginatedSales,
  isLoading,
  emptyMessage,
  search,
  statusFilter,
  paymentMethodFilter,
  dateFilter,
  startDate,
  endDate,
  branchFilter,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  onSearchChange,
  onStatusFilterChange,
  onPaymentMethodFilterChange,
  onDateFilterChange,
  onStartDateChange,
  onEndDateChange,
  onBranchFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onEdit,
  onView,
  onDelete,
  onCancel,
  canEdit,
  canDelete,
  canViewDetails,
  canToggleStatus,
}: SalesContentProps) {
  const viewport = useViewport();

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Fase 14.86: estadísticas resumidas también en móvil (compacto) */}
      <div className={viewport.isMobile ? "block" : "block"}>
        <SalesStats
          stats={stats}
          isLoading={isLoading}
          compact={viewport.isMobile}
        />
      </div>

      {/* Filtros - Siempre visibles */}
      <SalesFilters
        search={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
        paymentMethodFilter={paymentMethodFilter}
        onPaymentMethodFilterChange={onPaymentMethodFilterChange}
        dateFilter={dateFilter}
        onDateFilterChange={onDateFilterChange}
        startDate={startDate}
        onStartDateChange={onStartDateChange}
        endDate={endDate}
        onEndDateChange={onEndDateChange}
        branchFilter={branchFilter}
        onBranchFilterChange={onBranchFilterChange}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
        branches={branches}
      />

      {/* Tabla para desktop */}
      {viewport.isDesktop && (
        <SalesTable
          sales={paginatedSales}
          isLoading={isLoading}
          emptyMessage={emptyMessage}
          onEdit={onEdit}
          onView={onView}
          onDelete={onDelete}
          onCancel={onCancel}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewDetails={canViewDetails}
          canToggleStatus={canToggleStatus}
        />
      )}

      {/* Cards para móvil y tablet */}
      {(viewport.isMobile || viewport.isTablet) && (
        <SalesMobileView
          sales={paginatedSales}
          isLoading={isLoading}
          emptyMessage={emptyMessage}
          onEdit={onEdit}
          onView={onView}
          onDelete={onDelete}
          onCancel={onCancel}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewDetails={canViewDetails}
          canToggleStatus={canToggleStatus}
        />
      )}

      {/* Paginación - Siempre visible al final */}
      <SalesPagination
        currentPage={currentPage}
        totalPages={totalPages}
        setCurrentPage={onPageChange}
      />
    </div>
  );
}
