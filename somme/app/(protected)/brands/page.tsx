"use client";

import { useBrandsManagement } from "@/hooks/use-brands-management";
import { BrandsHeader } from "@/components/brands/brands-header";
import { BrandsContent } from "@/components/brands/brands-content";
import { BrandsDialogs } from "@/components/brands/brands-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function BrandsPage() {
  const { canView, canCreate, canEdit, canDelete, canToggleStatus } = usePermissions();
  
  const {
    brands,
    isLoading,
    search,
    statusFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    selectedBrand,
    deleteDialogOpen,
    brandToDelete,
    toggleDialogOpen,
    brandToToggle,
    nextActive,
    isToggling,
    paginatedBrands,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setSelectedBrand,
    setDeleteDialogOpen,
    setBrandToDelete,
    setToggleDialogOpen,
    setBrandToToggle,
    setNextActive,
    setIsToggling,
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleRequestToggleActive,
    confirmToggleActive,
    handleFormSuccess,
  } = useBrandsManagement();

  if (!canView("brands")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <BrandsHeader 
        onNew={handleNew} 
        canCreate={canCreate("brands")} 
      />

      <BrandsContent
        brands={brands}
        paginatedBrands={paginatedBrands}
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
        onToggleActive={handleRequestToggleActive}
        canEdit={canEdit("brands")}
        canDelete={canDelete("brands")}
        canToggleStatus={canToggleStatus("brands")}
      />

      <BrandsDialogs
        formOpen={formOpen}
        onFormOpenChange={setFormOpen}
        selectedBrand={selectedBrand}
        onFormSuccess={handleFormSuccess}
        deleteDialogOpen={deleteDialogOpen}
        onDeleteDialogOpenChange={setDeleteDialogOpen}
        onDeleteConfirm={confirmDelete}
        brandToDelete={brandToDelete}
        toggleDialogOpen={toggleDialogOpen}
        onToggleDialogOpenChange={setToggleDialogOpen}
        onToggleConfirm={confirmToggleActive}
        isToggling={isToggling}
        nextActive={nextActive}
        brandToToggle={brandToToggle}
      />
    </div>
  );
}