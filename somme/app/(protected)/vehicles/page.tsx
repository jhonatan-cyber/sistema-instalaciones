"use client";

import { useVehiclesManagement } from "@/hooks/use-vehicles-management";
import { VehiclesHeaderNew } from "@/components/vehicles/vehicles-header-new";
import { VehiclesContent } from "@/components/vehicles/vehicles-content";
import { VehiclesDialogs } from "@/components/vehicles/vehicles-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function VehiclesPage() {
  const { canView, canCreate, canEdit, canDelete, canViewDetails, canToggleStatus } = usePermissions();
  
  const {
    vehicles,
    isLoading,
    search,
    statusFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    deleteDialogOpen,
    selectedVehicle,
    vehicleToDelete,
    toggleDialogOpen,
    vehicleToToggle,
    nextActive,
    isToggling,
    assignOperatorsOpen,
    vehicleToAssign,
    paginatedVehicles,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setSelectedVehicle,
    setVehicleToDelete,
    setToggleDialogOpen,
    setVehicleToToggle,
    setNextActive,
    setAssignOperatorsOpen,
    setVehicleToAssign,
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleToggleStatus,
    confirmToggleStatus,
    handleFormSuccess,
    handleAssignOperators,
    handleAssignSuccess,
  } = useVehiclesManagement();

  // Verificar permisos
  if (!canView("vehicles")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <VehiclesHeaderNew 
        onCreateNew={handleNew} 
        canCreate={canCreate("vehicles")} 
      />

      <VehiclesContent
        vehicles={vehicles}
        paginatedVehicles={paginatedVehicles}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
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
        onToggleStatus={handleToggleStatus}
        onAssignOperators={handleAssignOperators}
        canEdit={canEdit("vehicles")}
        canDelete={canDelete("vehicles")}
        canToggleStatus={canToggleStatus("vehicles")}
      />

      <VehiclesDialogs
        formOpen={formOpen}
        onFormOpenChange={setFormOpen}
        selectedVehicle={selectedVehicle}
        onFormSuccess={handleFormSuccess}
        deleteDialogOpen={deleteDialogOpen}
        onDeleteDialogOpenChange={setDeleteDialogOpen}
        onDeleteConfirm={confirmDelete}
        vehicleToDelete={vehicleToDelete}
        toggleDialogOpen={toggleDialogOpen}
        onToggleDialogOpenChange={setToggleDialogOpen}
        onToggleConfirm={confirmToggleStatus}
        vehicleToToggle={vehicleToToggle}
        nextActive={nextActive}
        isToggling={isToggling}
        assignOperatorsOpen={assignOperatorsOpen}
        onAssignOperatorsOpenChange={setAssignOperatorsOpen}
        vehicleToAssign={vehicleToAssign}
        onAssignSuccess={() => handleAssignSuccess(vehicleToAssign!)}
      />
    </div>
  );
}
