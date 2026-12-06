"use client";

import { useBranchesManagement } from "@/hooks/use-branches-management";
import { BranchesHeader } from "@/components/branches/branches-header";
import { BranchesContent } from "@/components/branches/branches-content";
import { BranchesDialogs } from "@/components/branches/branches-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function BranchesPage() {
  const { canView, canCreate } = usePermissions();
  
  const {
    branches,
    isLoading,
    search,
    itemsPerPage,
    currentPage,
    formOpen,
    selectedBranch,
    deleteDialogOpen,
    branchToDelete,
    toggleDialogOpen,
    branchToToggle,
    nextActive,
    isToggling,
    filteredBranches,
    paginatedBranches,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setToggleDialogOpen,
    handleNew,
    handleEdit,
    handleDelete,
    handleRequestToggleActive,
    confirmDelete,
    handleFormSuccess,
    confirmToggleActive,
  } = useBranchesManagement();

  // Verificar permisos
  if (!canView("branches")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <BranchesHeader 
        onCreateNew={handleNew} 
        canCreate={canCreate("branches")} 
      />

      <BranchesContent
        branches={branches}
        paginatedBranches={paginatedBranches}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        search={search}
        itemsPerPage={itemsPerPage}
        currentPage={currentPage}
        totalPages={totalPages}
        stats={stats}
        onSearchChange={setSearch}
        onItemsPerPageChange={setItemsPerPage}
        onPageChange={setCurrentPage}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onToggleActive={handleRequestToggleActive}
      />

      <BranchesDialogs
        formOpen={formOpen}
        onFormOpenChange={setFormOpen}
        selectedBranch={selectedBranch}
        onFormSuccess={handleFormSuccess}
        deleteDialogOpen={deleteDialogOpen}
        onDeleteDialogOpenChange={setDeleteDialogOpen}
        onDeleteConfirm={confirmDelete}
        branchToDelete={branchToDelete}
        toggleDialogOpen={toggleDialogOpen}
        onToggleDialogOpenChange={setToggleDialogOpen}
        onToggleConfirm={confirmToggleActive}
        isToggling={isToggling}
        nextActive={nextActive}
        branchToToggle={branchToToggle}
      />
    </div>
  );
}

