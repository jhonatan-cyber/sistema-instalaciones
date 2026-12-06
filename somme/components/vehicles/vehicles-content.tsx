import { VehiclesStats } from "@/components/vehicles/vehicles-stats";
import { VehiclesFilters } from "@/components/vehicles/vehicles-filters";
import { VehiclesCardView } from "@/components/vehicles/vehicles-card-view";
import { UsersPagination } from "@/components/users/users-pagination";
import type { Vehicle } from "@/lib/types";

interface VehiclesContentProps {
  vehicles: Vehicle[];
  paginatedVehicles: Vehicle[];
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
    withOperators: number;
  };
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
  onToggleStatus: (vehicle: Vehicle, active: boolean) => void;
  onAssignOperators: (vehicle: Vehicle) => void;
  canEdit: boolean;
  canDelete: boolean;
  canToggleStatus: boolean;
}

export function VehiclesContent({
  vehicles,
  paginatedVehicles,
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
  onToggleStatus,
  onAssignOperators,
  canEdit,
  canDelete,
  canToggleStatus,
}: VehiclesContentProps) {
  return (
    <>
      {/* Estadísticas - Oculto en móvil */}
      <div className="hidden md:block">
        <VehiclesStats
          total={stats.total}
          active={stats.active}
          inactive={stats.inactive}
          withOperators={stats.withOperators}
        />
      </div>

      <VehiclesFilters
        search={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
      />

      <VehiclesCardView
        vehicles={paginatedVehicles}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleStatus={onToggleStatus}
        onAssignOperators={onAssignOperators}
        canEdit={canEdit}
        canDelete={canDelete}
        canToggleStatus={canToggleStatus}
      />

      <UsersPagination
        currentPage={currentPage}
        totalPages={totalPages}
        setCurrentPage={onPageChange}
      />
    </>
  );
}
