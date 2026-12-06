"use client";

import { useQuotationsManagement } from "@/hooks/use-quotations-management";
import { QuotationsHeader } from "@/components/quotations/quotations-header";
import { QuotationsContent } from "@/components/quotations/quotations-content";
import { QuotationsDialogs } from "@/components/quotations/quotations-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function QuotationsPage() {
  const { canView, canCreate, canEdit, canDelete, canViewDetails, canToggleStatus } = usePermissions();
  
  const {
    quotations,
    isLoading,
    search,
    statusFilter,
    dateFilter,
    branchFilter,
    branches,
    itemsPerPage,
    currentPage,
    formOpen,
    detailsOpen,
    saleFormOpen,
    selectedQuotation,
    quotationToView,
    quotationToConvert,
    deleteDialogOpen,
    quotationToDelete,
    paginatedQuotations,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setStatusFilter,
    setDateFilter,
    setBranchFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDetailsOpen,
    setSaleFormOpen,
    setSelectedQuotation,
    setQuotationToView,
    setQuotationToConvert,
    setDeleteDialogOpen,
    setQuotationToDelete,
    handleNew,
    handleEdit,
    handleView,
    handleDelete,
    confirmDelete,
    handleConvertToSale,
    handleFormSuccess,
    handleSaleFormSuccess,
  } = useQuotationsManagement();

  // Verificar permisos
  if (!canView("quotations")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <QuotationsHeader 
        onCreateNew={handleNew} 
        canCreate={canCreate("quotations")} 
      />

      <QuotationsContent
        quotations={quotations}
        paginatedQuotations={paginatedQuotations}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        search={search}
        statusFilter={statusFilter}
        dateFilter={dateFilter}
        branchFilter={branchFilter}
        branches={branches}
        itemsPerPage={itemsPerPage}
        currentPage={currentPage}
        totalPages={totalPages}
        stats={stats}
        onSearchChange={setSearch}
        onStatusFilterChange={setStatusFilter}
        onDateFilterChange={setDateFilter}
        onBranchFilterChange={setBranchFilter}
        onItemsPerPageChange={setItemsPerPage}
        onPageChange={setCurrentPage}
        onEdit={handleEdit}
        onView={handleView}
        onDelete={handleDelete}
        onConvertToSale={handleConvertToSale}
        canEdit={canEdit("quotations")}
        canDelete={canDelete("quotations")}
        canViewDetails={canViewDetails("quotations")}
        canToggleStatus={canToggleStatus("quotations")}
      />

      <QuotationsDialogs
        formOpen={formOpen}
        onFormOpenChange={setFormOpen}
        selectedQuotation={selectedQuotation}
        onFormSuccess={handleFormSuccess}
        detailsOpen={detailsOpen}
        onDetailsOpenChange={setDetailsOpen}
        quotationToView={quotationToView}
        saleFormOpen={saleFormOpen}
        onSaleFormOpenChange={setSaleFormOpen}
        quotationToConvert={quotationToConvert}
        onSaleFormSuccess={handleSaleFormSuccess}
        deleteDialogOpen={deleteDialogOpen}
        onDeleteDialogOpenChange={setDeleteDialogOpen}
        onDeleteConfirm={confirmDelete}
        quotationToDelete={quotationToDelete}
      />
    </div>
  );
}
