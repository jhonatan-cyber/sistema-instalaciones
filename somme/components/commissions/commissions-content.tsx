import { CommissionsStats } from "@/components/commissions/commissions-stats";
import { CommissionsFilters } from "@/components/commissions/commissions-filters";
import { CommissionsTable } from "@/components/commissions/commissions-table";
import { CommissionsMobileView } from "@/components/commissions/commissions-mobile-view";
import { CommissionsPagination } from "@/components/commissions/commissions-pagination";
import type { Commission } from "@/lib/types";

interface CommissionsContentProps {
  commissions: Commission[];
  paginatedCommissions: Commission[];
  loading: boolean;
  emptyMessage: string;
  searchTerm: string;
  typeFilter: string;
  statusFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    totalAmount: number;
    paid: number;
    pending: number;
  };
  onSearchChange: (value: string) => void;
  onTypeFilterChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onPayment: (commission: Commission) => void;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
  canToggleStatus: boolean;
}

export function CommissionsContent({
  commissions,
  paginatedCommissions,
  loading,
  emptyMessage,
  searchTerm,
  typeFilter,
  statusFilter,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  onSearchChange,
  onTypeFilterChange,
  onStatusFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onPayment,
  canCreate,
  canEdit,
  canDelete,
  canViewDetails,
  canToggleStatus,
}: CommissionsContentProps) {
  return (
    <>
      {/* Estadísticas - Oculto en móvil */}
      <div className="hidden md:block">
        <CommissionsStats
          commissions={commissions}
        />
      </div>

      <CommissionsFilters
        searchTerm={searchTerm}
        setSearchTerm={onSearchChange}
        typeFilter={typeFilter}
        setTypeFilter={onTypeFilterChange}
        statusFilter={statusFilter}
        setStatusFilter={onStatusFilterChange}
        itemsPerPage={itemsPerPage}
        setItemsPerPage={onItemsPerPageChange}
      />

      {/* Vista de escritorio */}
      <div className="hidden md:block">
        <CommissionsTable
          commissions={paginatedCommissions}
          isLoading={loading}
          searchTerm={searchTerm}
        />
      </div>

      {/* Vista móvil */}
      <div className="md:hidden">
        <CommissionsMobileView
          commissions={paginatedCommissions}
          isLoading={loading}
          searchTerm={searchTerm}
        />
      </div>

      <CommissionsPagination
        currentPage={currentPage}
        totalPages={totalPages}
        setCurrentPage={onPageChange}
      />
    </>
  );
}
