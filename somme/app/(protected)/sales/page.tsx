"use client";

import { useSalesManagement } from "@/hooks/use-sales-management";
import { SalesHeader } from "@/components/sales/sales-header";
import { SalesContent } from "@/components/sales/sales-content";
import { SalesDialogs } from "@/components/sales/sales-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";
import { ViewportProvider } from "@/hooks/use-viewport";
import { useCashStatus } from "@/hooks/use-cash-status";

export default function SalesPage() {
  const { canView, canCreate, canEdit, canDelete, canViewDetails, canToggleStatus } = usePermissions();
  const { cashStatus } = useCashStatus();

  const {
    sales,
    branches,
    isLoading,
    search,
    statusFilter,
    paymentMethodFilter,
    dateFilter,
    startDate,
    endDate,
    branchFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    deleteDialogOpen,
    selectedSale,
    saleToDelete,
    detailsOpen,
    cancelDialogOpen,
    saleToCancel,
    paginatedSales,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setStatusFilter,
    setPaymentMethodFilter,
    setDateFilter,
    setStartDate,
    setEndDate,
    setBranchFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setDetailsOpen,
    setCancelDialogOpen,
    handleNew,
    handleEdit,
    handleView,
    handleDelete,
    confirmDelete,
    handleCancel,
    confirmCancel,
    handleFormSuccess,
    handleExport,
    isExporting,
  } = useSalesManagement();

  if (!canView("sales")) {
    return <NoPermission />;
  }


  const canCreateSale = canCreate("sales") && cashStatus.isOpen;

  return (
    <ViewportProvider>
      <div className="space-y-4 md:space-y-6">
        <SalesHeader
          onCreateNew={handleNew}
          canCreate={canCreateSale}
          cashStatusOpen={cashStatus.isOpen}
          onExport={handleExport}
          isExporting={isExporting}
        />

        <SalesContent
          sales={sales}
          branches={branches}
          paginatedSales={paginatedSales}
          isLoading={isLoading}
          emptyMessage={emptyMessage}
          search={search}
          statusFilter={statusFilter}
          paymentMethodFilter={paymentMethodFilter}
          dateFilter={dateFilter}
          startDate={startDate}
          endDate={endDate}
          branchFilter={branchFilter}
          itemsPerPage={itemsPerPage}
          currentPage={currentPage}
          totalPages={totalPages}
          stats={stats}
          onSearchChange={setSearch}
          onStatusFilterChange={setStatusFilter}
          onPaymentMethodFilterChange={setPaymentMethodFilter}
          onDateFilterChange={setDateFilter}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onBranchFilterChange={setBranchFilter}
          onItemsPerPageChange={setItemsPerPage}
          onPageChange={setCurrentPage}
          onEdit={handleEdit}
          onView={handleView}
          onDelete={handleDelete}
          onCancel={handleCancel}
          canEdit={canEdit("sales")}
          canDelete={canDelete("sales")}
          canViewDetails={canViewDetails("sales")}
          canToggleStatus={canToggleStatus("sales")}
        />

        <SalesDialogs
          formOpen={formOpen}
          onFormOpenChange={setFormOpen}
          selectedSale={selectedSale}
          onFormSuccess={handleFormSuccess}
          deleteDialogOpen={deleteDialogOpen}
          onDeleteDialogOpenChange={setDeleteDialogOpen}
          onDeleteConfirm={confirmDelete}
          saleToDelete={saleToDelete}
          detailsOpen={detailsOpen}
          onDetailsOpenChange={setDetailsOpen}
          saleToView={selectedSale}
          cancelDialogOpen={cancelDialogOpen}
          onCancelDialogOpenChange={setCancelDialogOpen}
          saleToCancel={saleToCancel}
          onCancelConfirm={confirmCancel}
        />
      </div>
    </ViewportProvider>
  );
}
