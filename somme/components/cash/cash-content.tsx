import { CashStats } from "@/components/cash/cash-stats";
import { CashFilters } from "@/components/cash/cash-filters";
import { CashCards } from "@/components/cash/cash-cards";
import { CashPagination } from "@/components/cash/cash-pagination";
import type { CashRecord } from "@/lib/types";

interface CashContentProps {
  cashRecords: CashRecord[];
  paginatedCashRecords: CashRecord[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  selectedDates: Date[];
  branchFilter: string;
  monthFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    totalRecords: number;
    totalIncome: number;
    totalExpense: number;
    balance: number;
    openCashes: number;
    closedCashes: number;
    totalSales: number;
    totalCancelledSales: number;
    totalExpenseRecords: number;
  };
  activeBranches: Array<{ id: string; name: string }>;
  onSearchChange: (value: string) => void;
  onDatesChange: (dates: Date[]) => void;
  onBranchFilterChange: (value: string) => void;
  onMonthFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (record: CashRecord) => void;
  onView: (record: CashRecord) => void;
  onDelete: (record: CashRecord) => void;
  onCloseCash: (record: CashRecord) => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
}

export function CashContent({
  cashRecords,
  paginatedCashRecords,
  isLoading,
  emptyMessage,
  search,
  selectedDates,
  branchFilter,
  monthFilter,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  activeBranches,
  onSearchChange,
  onDatesChange,
  onBranchFilterChange,
  onMonthFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onEdit,
  onView,
  onDelete,
  onCloseCash,
  canEdit,
  canDelete,
  canViewDetails,
}: CashContentProps) {
  return (
    <div className="min-w-0 space-y-4 md:space-y-6">
      {/* Estadísticas - Versión completa para desktop */}
      <div className="hidden md:block">
        <CashStats
          totalRecords={stats.totalRecords}
          totalIncome={stats.totalIncome}
          totalExpenses={stats.totalExpense}
          netBalance={stats.balance}
          openCashes={stats.openCashes}
          closedCashes={stats.closedCashes}
          totalSales={stats.totalSales}
          totalCancelledSales={stats.totalCancelledSales}
          totalExpenseRecords={stats.totalExpenseRecords}
          isLoading={isLoading}
        />
      </div>

      {/* Estadísticas - Versión móvil (solo las más importantes) */}
      <div className="block md:hidden">
        <CashStats
          totalRecords={stats.totalRecords}
          totalIncome={stats.totalIncome}
          totalExpenses={stats.totalExpense}
          netBalance={stats.balance}
          openCashes={stats.openCashes}
          closedCashes={stats.closedCashes}
          totalSales={stats.totalSales}
          totalCancelledSales={stats.totalCancelledSales}
          totalExpenseRecords={stats.totalExpenseRecords}
          isLoading={isLoading}
        />
      </div>

      <CashFilters
        search={search}
        onSearchChange={onSearchChange}
        selectedDates={selectedDates}
        onDatesChange={onDatesChange}
        branchFilter={branchFilter}
        onBranchFilterChange={onBranchFilterChange}
        monthFilter={monthFilter}
        onMonthFilterChange={onMonthFilterChange}
        branches={activeBranches}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
      />

      <CashCards
        records={paginatedCashRecords}
        isLoading={isLoading}
        search={search}
        onView={onView}
        onCloseCash={onCloseCash}
      />

      <CashPagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </div>
  );
}
