import { UsersStats } from "@/components/users/users-stats";
import { UsersFilters } from "@/components/users/users-filters";
import { UsersTable } from "@/components/users/users-table";
import { UsersMobileView } from "@/components/users/users-mobile-view";
import { UsersPagination } from "@/components/users/users-pagination";
import type { User } from "@/lib/types";

interface UsersContentProps {
  users: User[];
  paginatedUsers: User[];
  isLoading: boolean;
  searchQuery: string;
  statusFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onToggleStatus: (user: User, active: boolean) => void;
  onViewDetails: (user: User) => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
  canToggleStatus: boolean;
}

export function UsersContent({
  users,
  paginatedUsers,
  isLoading,
  searchQuery,
  statusFilter,
  itemsPerPage,
  currentPage,
  totalPages,
  onSearchChange,
  onStatusFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onEdit,
  onDelete,
  onToggleStatus,
  onViewDetails,
  canEdit,
  canDelete,
  canViewDetails,
  canToggleStatus,
}: UsersContentProps) {
  // Wrapper para onToggleStatus para que coincida con la firma esperada por los componentes
  const handleToggleUserStatus = (user: User) => {
    const newStatus = user.status === "active" ? false : true
    onToggleStatus(user, newStatus)
  }

  return (
    <>
      {/* Estadísticas - Oculto solo en móvil pequeño */}
      <div className="hidden sm:block">
        <UsersStats users={users} />
      </div>

      <UsersFilters
        searchQuery={searchQuery}
        setSearchQuery={onSearchChange}
        statusFilter={statusFilter}
        setStatusFilter={onStatusFilterChange}
        itemsPerPage={itemsPerPage}
        setItemsPerPage={onItemsPerPageChange}
      />

      {/* Vista de escritorio - Solo desktop */}
      <div className="hidden xl:block">
        <UsersTable
          users={paginatedUsers}
          isLoading={isLoading}
          onEditUser={onEdit}
          onDeleteUser={onDelete}
          onToggleUserStatus={handleToggleUserStatus}
          onViewDetails={onViewDetails}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewDetails={canViewDetails}
          canToggleStatus={canToggleStatus}
        />
      </div>

      {/* Vista de cards - Móvil y tablet */}
      <div className="xl:hidden">
        <UsersMobileView
          users={paginatedUsers}
          isLoading={isLoading}
          onEditUser={onEdit}
          onDeleteUser={onDelete}
          onToggleUserStatus={handleToggleUserStatus}
          onViewDetails={onViewDetails}
          canEdit={canEdit}
          canDelete={canDelete}
          canViewDetails={canViewDetails}
          canToggleStatus={canToggleStatus}
        />
      </div>

      <UsersPagination
        currentPage={currentPage}
        totalPages={totalPages}
        setCurrentPage={onPageChange}
      />
    </>
  );
}
