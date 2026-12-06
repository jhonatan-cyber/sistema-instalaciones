import { QuotationsStats } from "@/components/quotations/quotations-stats";
import { QuotationsFilters } from "@/components/quotations/quotations-filters";
import { QuotationsTable } from "@/components/quotations/quotations-table";
import { QuotationsCards } from "@/components/quotations/quotations-cards";
import { QuotationsPagination } from "@/components/quotations/quotations-pagination";
import type { Quotation } from "@/lib/types";

interface QuotationsContentProps {
  quotations: Quotation[];
  paginatedQuotations: Quotation[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  statusFilter: string;
  dateFilter: string;
  branchFilter: string;
  branches: Array<{ id: string; name: string }>;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    pending: number;
    approved: number;
    converted: number;
    totalValue: number;
  };
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onDateFilterChange: (value: string) => void;
  onBranchFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (quotation: Quotation) => void;
  onView: (quotation: Quotation) => void;
  onDelete: (quotation: Quotation) => void;
  onConvertToSale: (quotation: Quotation) => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
  canToggleStatus: boolean;
}

export function QuotationsContent({
  quotations,
  paginatedQuotations,
  isLoading,
  emptyMessage,
  search,
  statusFilter,
  dateFilter,
  branchFilter,
  branches,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  onSearchChange,
  onStatusFilterChange,
  onDateFilterChange,
  onBranchFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onEdit,
  onView,
  onDelete,
  onConvertToSale,
  canEdit,
  canDelete,
  canViewDetails,
  canToggleStatus,
}: QuotationsContentProps) {
  return (
    <>
      <div className="hidden md:block">
        <QuotationsStats
          total={stats.total}
          active={stats.pending}
          expired={stats.approved}
          converted={stats.converted}
          totalValue={stats.totalValue}
        />
      </div>

      <QuotationsFilters
        search={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
        dateFilter={dateFilter}
        onDateFilterChange={onDateFilterChange}
        branchFilter={branchFilter}
        onBranchFilterChange={onBranchFilterChange}
        branches={branches}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
      />

      <div className="hidden md:block">
        <QuotationsTable
          quotations={paginatedQuotations}
          isLoading={isLoading}
          emptyMessage={emptyMessage}
          onEdit={onEdit}
          onView={onView}
          onDelete={onDelete}
          onConvertToSale={onConvertToSale}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewDetails={canViewDetails}
          canToggleStatus={canToggleStatus}
        />
      </div>

      <div className="md:hidden">
        <QuotationsCards
          quotations={paginatedQuotations}
          isLoading={isLoading}
          emptyMessage={emptyMessage}
          onEdit={onEdit}
          onView={onView}
          onDelete={onDelete}
          onConvertToSale={onConvertToSale}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewDetails={canViewDetails}
          canToggleStatus={canToggleStatus}
        />
      </div>

      <QuotationsPagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </>
  );
}
