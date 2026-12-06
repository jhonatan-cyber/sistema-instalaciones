"use client";

import { useSuppliersManagement } from "@/hooks/use-suppliers-management";
import { SuppliersHeader } from "@/components/suppliers/suppliers-header";
import { SuppliersContent } from "@/components/suppliers/suppliers-content";
import { SuppliersDialogs } from "@/components/suppliers/suppliers-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function SuppliersPage() {
  const { canView, canCreate, canEdit, canDelete } = usePermissions();
  
  const {
    suppliers,
    isLoading,
    search,
    statusFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    selectedSupplier,
    deleteDialogOpen,
    supplierToDelete,
    toggleDialogOpen,
    supplierToToggle,
    detailsOpen,
    nextActive,
    isToggling,
    paginatedSuppliers,
    totalPages,
    stats,
    setSearch,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setSelectedSupplier,
    setSupplierToDelete,
    setToggleDialogOpen,
    setSupplierToToggle,
    setDetailsOpen,
    setNextActive,
    setIsToggling,
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleRequestToggleActive,
    confirmToggleActive,
    handleFormSuccess,
    handleViewDetails,
  } = useSuppliersManagement();

  // Verificar permisos
  if (!canView("suppliers")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <SuppliersHeader 
        onCreateNew={handleNew} 
        canCreate={canCreate("suppliers")} 
      />

      <SuppliersContent
        suppliers={suppliers}
        paginatedSuppliers={paginatedSuppliers}
        isLoading={isLoading}
        emptyMessage={search || statusFilter !== "all" ? "No se encontraron proveedores con los filtros aplicados" : "No hay proveedores registrados"}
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
        canEdit={canEdit("suppliers")}
        canDelete={canDelete("suppliers")}
        canToggleStatus={canEdit("suppliers")}
        canViewDetails={canView("suppliers")}
      />

      <SuppliersDialogs
        formOpen={formOpen}
        onFormOpenChange={setFormOpen}
        selectedSupplier={selectedSupplier}
        onFormSuccess={handleFormSuccess}
        deleteDialogOpen={deleteDialogOpen}
        onDeleteDialogOpenChange={setDeleteDialogOpen}
        onDeleteConfirm={confirmDelete}
        supplierToDelete={supplierToDelete}
        toggleDialogOpen={toggleDialogOpen}
        onToggleDialogOpenChange={setToggleDialogOpen}
        onToggleConfirm={confirmToggleActive}
        isToggling={isToggling}
        nextActive={nextActive}
        supplierToToggle={supplierToToggle}
        detailsOpen={detailsOpen}
        onDetailsOpenChange={setDetailsOpen}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onToggleActive={handleRequestToggleActive}
        canEdit={canEdit("suppliers")}
        canDelete={canDelete("suppliers")}
        canToggleStatus={canEdit("suppliers")}
      />
    </div>
  );
}
