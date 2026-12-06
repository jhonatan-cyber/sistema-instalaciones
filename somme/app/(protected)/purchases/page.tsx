"use client";

import { useState } from "react";
import { usePurchasesManagement } from "@/hooks/use-purchases-management";
import { PurchasesHeader } from "@/components/purchases/purchases-header";
import { PurchasesContent } from "@/components/purchases/purchases-content";
import { PurchasesDialogs } from "@/components/purchases/purchases-dialogs";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";
import type { Purchase } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";

export default function PurchasesPage() {
    const { canView, canCreate, canEdit, canDelete, canViewDetails, canToggleStatus } = usePermissions();
    const [receiveDialogOpen, setReceiveDialogOpen] = useState(false);
    const [purchaseToReceive, setPurchaseToReceive] = useState<Purchase | null>(null);
    const [payingId, setPayingId] = useState<string | null>(null);
    
    const {
        purchases,
        isLoading,
        search,
        statusFilter,
        dateFilter,
        itemsPerPage,
        currentPage,
        formOpen,
        deleteDialogOpen,
        selectedPurchase,
        purchaseToDelete,
        detailsOpen,
        paginatedPurchases,
        totalPages,
        stats,
        emptyMessage,
        setSearch,
        setStatusFilter,
        setDateFilter,
        setItemsPerPage,
        setCurrentPage,
        setFormOpen,
        setDeleteDialogOpen,
        setDetailsOpen,
        handleNew,
        handleEdit,
        handleView,
        handleDelete,
        confirmDelete,
        handleFormSuccess,
    } = usePurchasesManagement();

    
    if (!canView("purchases")) {
        return <NoPermission />;
    }
    
    return (
        <div className="space-y-4 md:space-y-6">
            <PurchasesHeader 
                onCreateNew={handleNew} 
                canCreate={canCreate("purchases")} 
            />

            <PurchasesContent
                purchases={purchases}
                paginatedPurchases={paginatedPurchases}
                isLoading={isLoading}
                emptyMessage={emptyMessage}
                search={search}
                statusFilter={statusFilter}
                dateFilter={dateFilter}
                itemsPerPage={itemsPerPage}
                currentPage={currentPage}
                totalPages={totalPages}
                stats={stats}
                onSearchChange={setSearch}
                onStatusFilterChange={setStatusFilter}
                onDateFilterChange={setDateFilter}
                onItemsPerPageChange={setItemsPerPage}
                onPageChange={setCurrentPage}
                onEdit={handleEdit}
                onView={handleView}
                onDelete={handleDelete}
                onReceive={(purchase) => { setPurchaseToReceive(purchase); setReceiveDialogOpen(true) }}
                onPay={async (purchase) => {
                    if (payingId) return;
                    try {
                        setPayingId(purchase.id);
                        await apiFetchJson(`/api/purchases/${purchase.id}/pay`, { method: "POST" });
                        toast.success("Pago de compra registrado");
                        handleFormSuccess();
                    } catch (error) {
                        toast.error("No se pudo registrar el pago", { description: error instanceof Error ? error.message : undefined });
                    } finally {
                        setPayingId(null);
                    }
                }}
                canEdit={canEdit("purchases")}
                canDelete={canDelete("purchases")}
                canViewDetails={canViewDetails("purchases")}
                canToggleStatus={canToggleStatus("purchases")}
            />

            <PurchasesDialogs
                formOpen={formOpen}
                onFormOpenChange={setFormOpen}
                selectedPurchase={selectedPurchase}
                onFormSuccess={handleFormSuccess}
                deleteDialogOpen={deleteDialogOpen}
                onDeleteDialogOpenChange={setDeleteDialogOpen}
                onDeleteConfirm={confirmDelete}
                purchaseToDelete={purchaseToDelete}
                detailsOpen={detailsOpen}
                onDetailsOpenChange={setDetailsOpen}
                purchaseToView={selectedPurchase}
                receiveDialogOpen={receiveDialogOpen}
                onReceiveDialogOpenChange={setReceiveDialogOpen}
                purchaseToReceive={purchaseToReceive}
            />
        </div>
    );
}

