import { useState, useEffect, useMemo, useCallback } from "react";
import type { Purchase } from "@/lib/types";
import { usePurchasesData } from "@/hooks/use-purchases-data";
import {
  calculatePurchaseStats,
  getPurchasesEmptyMessage,
  paginatePurchases,
} from "@/hooks/purchases/purchases-management-helpers";
import { logger } from "@/lib/server/logger";

export function usePurchasesManagement() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [purchaseToDelete, setPurchaseToDelete] = useState<Purchase | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const { purchases, isLoading, refetchPurchases, deletePurchase } =
    usePurchasesData({
      search,
      status: statusFilter,
      dateFilter,
    });

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, dateFilter, itemsPerPage]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(purchases.length / itemsPerPage));
  }, [purchases.length, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedPurchases = useMemo(() => {
    return paginatePurchases(purchases, currentPage, itemsPerPage);
  }, [purchases, currentPage, itemsPerPage]);

  const stats = useMemo(() => {
    return calculatePurchaseStats(purchases);
  }, [purchases]);

  const handleNew = useCallback(() => {
    setSelectedPurchase(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((purchase: Purchase) => {
    setSelectedPurchase(purchase);
    setFormOpen(true);
  }, []);

  const handleView = useCallback((purchase: Purchase) => {
    setSelectedPurchase(purchase);
    setDetailsOpen(true);
  }, []);

  const handleDelete = useCallback((purchase: Purchase) => {
    setPurchaseToDelete(purchase);
    setDeleteDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!purchaseToDelete) return;

    try {
      await deletePurchase(purchaseToDelete.id);
      await refetchPurchases();
    } catch (error) {
      logger.error("Error deleting purchase:", error);
    } finally {
      setDeleteDialogOpen(false);
      setPurchaseToDelete(null);
    }
  }, [deletePurchase, purchaseToDelete, refetchPurchases]);

  const handleFormSuccess = useCallback(() => {
    void refetchPurchases();
    setSelectedPurchase(null);
    setFormOpen(false);
  }, [refetchPurchases]);

  const emptyMessage = getPurchasesEmptyMessage({
    search,
    statusFilter,
    dateFilter,
  });

  return {
    // Data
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
    
    // Setters
    setSearch,
    setStatusFilter,
    setDateFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setSelectedPurchase,
    setPurchaseToDelete,
    setDetailsOpen,
    
    // Handlers
    handleNew,
    handleEdit,
    handleView,
    handleDelete,
    confirmDelete,
    handleFormSuccess,
  };
}
