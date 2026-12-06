"use client";

import { useCashManagement } from "@/hooks/use-cash-management";
import { CashHeader } from "@/components/cash/cash-header";
import { CashContent } from "@/components/cash/cash-content";
import { CashDialogs } from "@/components/cash/cash-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function CashPage() {
  const { canView, canCreate, canEdit, canDelete, canViewDetails, canToggleStatus } = usePermissions();
  
  const {
    cashRecords,
    isLoading,
    search,
    selectedDates,
    branchFilter,
    monthFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    deleteDialogOpen,
    selectedRecord,
    recordToDelete,
    detailsOpen,
    closeDialogOpen,
    activeBranches,
    paginatedCashRecords,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setSelectedDates,
    setBranchFilter,
    setMonthFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setSelectedRecord,
    setRecordToDelete,
    setDetailsOpen,
    setCloseDialogOpen,
    handleNew,
    handleEdit,
    handleView,
    handleDelete,
    handleCloseCash,
    confirmDelete,
    handleFormSuccess,
  } = useCashManagement();

  // Verificar permisos
  if (!canView("cash")) {
    return <NoPermission />;
  }

  return (
    <div className="min-w-0 space-y-4 overflow-x-clip md:space-y-6">
      <CashHeader 
        onCreateNew={handleNew} 
        canCreate={canCreate("cash")} 
      />

      <CashContent
        cashRecords={cashRecords}
        paginatedCashRecords={paginatedCashRecords}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        search={search}
        selectedDates={selectedDates}
        branchFilter={branchFilter}
        monthFilter={monthFilter}
        itemsPerPage={itemsPerPage}
        currentPage={currentPage}
        totalPages={totalPages}
        stats={stats}
        activeBranches={activeBranches}
        onSearchChange={setSearch}
        onDatesChange={setSelectedDates}
        onBranchFilterChange={setBranchFilter}
        onMonthFilterChange={setMonthFilter}
        onItemsPerPageChange={setItemsPerPage}
        onPageChange={setCurrentPage}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
        onCloseCash={handleCloseCash}
        canEdit={canEdit("cash")}
        canDelete={canDelete("cash")}
        canViewDetails={canViewDetails("cash")}
      />

      <CashDialogs
        formOpen={formOpen}
        onFormOpenChange={setFormOpen}
        selectedRecord={selectedRecord}
        onFormSuccess={handleFormSuccess}
        deleteDialogOpen={deleteDialogOpen}
        onDeleteDialogOpenChange={setDeleteDialogOpen}
        onDeleteConfirm={confirmDelete}
        recordToDelete={recordToDelete}
        detailsOpen={detailsOpen}
        onDetailsOpenChange={setDetailsOpen}
        recordToView={selectedRecord}
        closeDialogOpen={closeDialogOpen}
        onCloseDialogOpenChange={setCloseDialogOpen}
        recordToClose={selectedRecord}
      />
    </div>
  );
}

