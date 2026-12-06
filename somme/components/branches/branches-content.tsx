import { BranchesStats } from "@/components/branches/branches-stats";
import { BranchesFilters } from "@/components/branches/branches-filters";
import { BranchesTable } from "@/components/branches/branches-table";
import { BranchesMobileView } from "@/components/branches/branches-mobile-view";
import { BranchesPagination } from "@/components/branches/branches-pagination";
import type { Branch } from "@/lib/types";

interface BranchesContentProps {
  branches: Branch[];
  paginatedBranches: Branch[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    active: number;
    inactive: number;
  };
  onSearchChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (branch: Branch) => void;
  onDelete: (branch: Branch) => void;
  onToggleActive: (branch: Branch, active: boolean) => void;
}

export function BranchesContent({
  branches,
  paginatedBranches,
  isLoading,
  emptyMessage,
  search,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  onSearchChange,
  onItemsPerPageChange,
  onPageChange,
  onEdit,
  onDelete,
  onToggleActive,
}: BranchesContentProps) {
  return (
    <>
      {/* Estadísticas - Oculto en móvil */}
      <div className="hidden md:block">
        <BranchesStats
          total={stats.total}
          active={stats.active}
          inactive={stats.inactive}
        />
      </div>

      <BranchesFilters
        search={search}
        onSearchChange={onSearchChange}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
      />

      <BranchesTable
        branches={paginatedBranches}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleActive={onToggleActive}
      />

      <BranchesMobileView
        branches={paginatedBranches}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleActive={onToggleActive}
      />

      <BranchesPagination
        totalPages={totalPages}
        currentPage={currentPage}
        onPageChange={onPageChange}
      />
    </>
  );
}
