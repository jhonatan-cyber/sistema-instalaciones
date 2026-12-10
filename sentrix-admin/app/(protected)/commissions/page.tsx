"use client";

import { useCommissionsManagement } from "@/hooks/use-commissions-management";
import { CommissionsHeader } from "@/components/commissions/commissions-header";
import { CommissionsContent } from "@/components/commissions/commissions-content";
import { CommissionsDialogs } from "@/components/commissions/commissions-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function CommissionsPage() {
  const {
    canView,
    canCreate,
    canEdit,
    canDelete,
    canViewDetails,
    canToggleStatus,
  } = usePermissions();

  const {
    commissions,
    loading,
    searchTerm,
    typeFilter,
    statusFilter,
    itemsPerPage,
    currentPage,
    paymentDialogOpen,
    selectedCommission,
    createDialogOpen,
    paginatedCommissions,
    totalPages,
    stats,
    emptyMessage,
    setSearchTerm,
    setTypeFilter,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setPaymentDialogOpen,
    setCreateDialogOpen,
    handleNew,
    handlePayment,
    handleCreateSuccess,
    handlePaymentSuccess,
  } = useCommissionsManagement();

  // Verificar permisos
  if (!canView("commissions")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <CommissionsHeader
        onCreateNew={handleNew}
        canCreate={canCreate("commissions")}
      />

      <CommissionsContent
        commissions={commissions}
        paginatedCommissions={paginatedCommissions}
        loading={loading}
        emptyMessage={emptyMessage}
        searchTerm={searchTerm}
        typeFilter={typeFilter}
        statusFilter={statusFilter}
        itemsPerPage={itemsPerPage}
        currentPage={currentPage}
        totalPages={totalPages}
        stats={stats}
        onSearchChange={setSearchTerm}
        onTypeFilterChange={setTypeFilter}
        onStatusFilterChange={setStatusFilter}
        onItemsPerPageChange={setItemsPerPage}
        onPageChange={setCurrentPage}
        onPayment={handlePayment}
        canCreate={canCreate("commissions")}
        canEdit={canEdit("commissions")}
        canDelete={canDelete("commissions")}
        canViewDetails={canViewDetails("commissions")}
        canToggleStatus={canToggleStatus("commissions")}
      />

      <CommissionsDialogs
        paymentDialogOpen={paymentDialogOpen}
        onPaymentDialogOpenChange={setPaymentDialogOpen}
        selectedCommission={selectedCommission}
        onPaymentSuccess={handlePaymentSuccess}
        createDialogOpen={createDialogOpen}
        onCreateDialogOpenChange={setCreateDialogOpen}
        onCreateSuccess={handleCreateSuccess}
      />
    </div>
  );
}
