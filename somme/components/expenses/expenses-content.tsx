import { ExpensesStats } from "@/components/expenses/expenses-stats";
import { ExpensesFilters } from "@/components/expenses/expenses-filters";
import { ExpensesTable } from "@/components/expenses/expenses-table";
import { ExpensesMobileView } from "@/components/expenses/expenses-mobile-view";
import { ExpensesPagination } from "@/components/expenses/expenses-pagination";
import type { Expense } from "@/lib/types";

interface ExpensesContentProps {
  expenses: Expense[];
  paginatedExpenses: Expense[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  categoryFilter: string;
  dateFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    totalAmount: number;
    thisMonth: number;
    lastMonth: number;
  };
  categories: string[];
  onSearchChange: (value: string) => void;
  onCategoryFilterChange: (value: string) => void;
  onDateFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (expense: Expense) => void;
  onView: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
}

export function ExpensesContent({
  expenses,
  paginatedExpenses,
  isLoading,
  emptyMessage,
  search,
  categoryFilter,
  dateFilter,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  categories,
  onSearchChange,
  onCategoryFilterChange,
  onDateFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onEdit,
  onView,
  onDelete,
  canEdit,
  canDelete,
  canViewDetails,
}: ExpensesContentProps) {
  return (
    <>
      {/* Estadísticas - Oculto en móvil */}
      <div className="hidden md:block">
        <ExpensesStats
          totalExpenses={stats.total}
          totalAmount={stats.totalAmount}
          categoriesCount={0}
          topCategory="N/A"
        />
      </div>

      <ExpensesFilters
        search={search}
        onSearchChange={onSearchChange}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={onCategoryFilterChange}
        dateFilter={dateFilter}
        onDateFilterChange={onDateFilterChange}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
        categories={categories}
      />

      {/* Vista de escritorio */}
      <div className="hidden md:block">
        <ExpensesTable
          expenses={paginatedExpenses}
          isLoading={isLoading}
          search={search}
          onEdit={onEdit}
          onView={onView}
          onDelete={onDelete}
        />
      </div>

      {/* Vista móvil */}
      <div className="md:hidden">
        <ExpensesMobileView
          expenses={paginatedExpenses}
          isLoading={isLoading}
          search={search}
          onEdit={onEdit}
          onView={onView}
          onDelete={onDelete}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewDetails={canViewDetails}
        />
      </div>

      <ExpensesPagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </>
  );
}
