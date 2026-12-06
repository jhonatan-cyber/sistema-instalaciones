import { ClientsStats } from "@/components/clients/clients-stats";
import { ClientsFilters } from "@/components/clients/clients-filters";
import { ClientsTable } from "@/components/clients/clients-table";
import { ClientsMobileList } from "@/components/clients/clients-mobile-list";
import { ClientsPagination } from "@/components/clients/clients-pagination";
import type { Client } from "@/lib/types";

interface ClientsContentProps {
  clients: Client[];
  paginatedClients: Client[];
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
    clientsWithPhone: number;
    clientsWithAddress: number;
  };
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (page: number) => void;
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => void;
  onToggleActive: (client: Client, active: boolean) => void;
  onViewDetails: (client: Client) => void;
  canEdit: boolean;
  canDelete: boolean;
  canViewDetails: boolean;
  canToggleStatus: boolean;
}

export function ClientsContent({
  clients,
  paginatedClients,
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
  canViewDetails,
  canToggleStatus,
}: ClientsContentProps) {
  // Wrapper para onToggleActive para que coincida con la firma esperada por los componentes
  const handleToggleClientActive = (client: Client) => {
    const nextActive = !client.active
    onToggleActive(client, nextActive)
  }

  return (
    <>
      {/* Estadísticas - Oculto en móvil */}
      <div className="hidden md:block">
        <ClientsStats
          totalClients={stats.total}
          clientsWithPhone={stats.clientsWithPhone}
          clientsWithAddress={stats.clientsWithAddress}
          totalPurchases={stats.totalPurchases}
        />
      </div>

      <ClientsFilters
        search={search}
        onSearchChange={onSearchChange}
        statusFilter={statusFilter}
        onStatusFilterChange={onStatusFilterChange}
        itemsPerPage={itemsPerPage}
        onItemsPerPageChange={onItemsPerPageChange}
      />

      <ClientsTable
        clients={paginatedClients}
        isLoading={isLoading}
        search={search}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleActive={handleToggleClientActive}
        onView={onViewDetails}
        canEdit={canEdit}
        canDelete={canDelete}
        canToggleStatus={canToggleStatus}
        canViewDetails={canViewDetails}
      />

      <ClientsMobileList
        clients={paginatedClients}
        isLoading={isLoading}
        search={search}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleActive={handleToggleClientActive}
        canEdit={canEdit}
        canDelete={canDelete}
        canToggleStatus={canToggleStatus}
        canViewDetails={canViewDetails}
      />

      <ClientsPagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </>
  );
}
