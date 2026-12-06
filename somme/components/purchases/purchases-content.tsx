import { PurchasesStats } from "@/components/purchases/purchases-stats";
import { PurchasesFilters } from "@/components/purchases/purchases-filters";
import { PurchasesTable } from "@/components/purchases/purchases-table";
import { PurchasesPagination } from "@/components/purchases/purchases-pagination";
import type { Purchase } from "@/lib/types";

interface PurchasesContentProps {
  purchases: Purchase[];
  paginatedPurchases: Purchase[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  statusFilter: string;
  dateFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    pending: number;
    completed: number;
    cancelled: number;
    totalAmount: number;
  };
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onDateFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (purchase: Purchase) => void;
  onView: (purchase: Purchase) => void;
  onDelete: (purchase: Purchase) => void;
  onReceive: (purchase: Purchase) => void;
  onPay: (purchase: Purchase) => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
  canToggleStatus: boolean;
}

export function PurchasesContent({
  purchases,
  paginatedPurchases,
  isLoading,
  emptyMessage,
  search,
  statusFilter,
  dateFilter,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  onSearchChange,
  onStatusFilterChange,
  onDateFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onEdit,
  onView,
  onDelete,
  onReceive,
  onPay,
  canEdit,
  canDelete,
  canViewDetails,
  canToggleStatus,
}: PurchasesContentProps) {
  return (
    <>
      {/* Estadísticas - Oculto en móvil */}
      <div className="hidden md:block">
        <PurchasesStats
          total={stats.total}
          pending={stats.pending}
          completed={stats.completed}
          totalValue={stats.totalAmount}
        />
      </div>

      <PurchasesFilters
        search={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
        dateFilter={dateFilter}
        onDateFilterChange={onDateFilterChange}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
      />

      <PurchasesTable
        purchases={paginatedPurchases}
        isLoading={isLoading}
        search={search}
        onEdit={onEdit}
        onView={onView}
        onDelete={onDelete}
        onReceive={onReceive}
        onPay={onPay}
        canEdit={canEdit}
        canDelete={canDelete}
        canViewDetails={canViewDetails}
        canToggleStatus={canToggleStatus}
      />

      <PurchasesPagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </>
  );
}
