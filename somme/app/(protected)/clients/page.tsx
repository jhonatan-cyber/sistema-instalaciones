"use client";

import { useClientsManagement } from "@/hooks/use-clients-management";
import { ClientsHeader } from "@/components/clients/clients-header";
import { ClientsContent } from "@/components/clients/clients-content";
import { ClientsDialogs } from "@/components/clients/clients-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function ClientsPage() {
  const {
    canView,
    canCreate,
    canEdit,
    canDelete,
    canViewDetails,
    canToggleStatus,
  } = usePermissions();

  const {
    clients,
    isLoading,
    search,
    statusFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    deleteDialogOpen,
    selectedClient,
    clientToDelete,
    toggleDialogOpen,
    clientToToggle,
    nextActive,
    isToggling,
    detailsOpen,
    paginatedClients,
    totalPages,
    stats,
    setSearch,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setToggleDialogOpen,
    setDetailsOpen,
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleRequestToggleActive,
    confirmToggleActive,
    handleViewDetails,
    handleFormSuccess,
  } = useClientsManagement();

  // Verificar permisos
  if (!canView("clients")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <ClientsHeader onCreateNew={handleNew} canCreate={canCreate("clients")} />

      <ClientsContent
        clients={clients}
        paginatedClients={paginatedClients}
        isLoading={isLoading}
        emptyMessage={
          search || statusFilter !== "all"
            ? "No se encontraron clientes con los filtros aplicados"
            : "No hay clientes registrados"
        }
        search={search}
        statusFilter={statusFilter}
        itemsPerPage={itemsPerPage}
        currentPage={currentPage}
        totalPages={totalPages}
        stats={stats}
        onSearchChange={setSearch}
        onStatusFilterChange={setStatusFilter}
        onItemsPerPageChange={setItemsPerPage}
        onPageChange={setCurrentPage}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onToggleActive={handleRequestToggleActive}
        onViewDetails={handleViewDetails}
        canEdit={canEdit("clients")}
        canDelete={canDelete("clients")}
        canViewDetails={canViewDetails("clients")}
        canToggleStatus={canToggleStatus("clients")}
      />

      <ClientsDialogs
        formOpen={formOpen}
        onFormOpenChange={setFormOpen}
        selectedClient={selectedClient}
        onFormSuccess={handleFormSuccess}
        deleteDialogOpen={deleteDialogOpen}
        onDeleteDialogOpenChange={setDeleteDialogOpen}
        onDeleteConfirm={confirmDelete}
        clientToDelete={clientToDelete}
        toggleDialogOpen={toggleDialogOpen}
        onToggleDialogOpenChange={setToggleDialogOpen}
        onToggleConfirm={confirmToggleActive}
        isToggling={isToggling}
        nextActive={nextActive}
        clientToToggle={clientToToggle}
        detailsOpen={detailsOpen}
        onDetailsOpenChange={setDetailsOpen}
      />
    </div>
  );
}
