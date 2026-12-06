import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { Commission } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

interface CommissionStats {
  total: number;
  totalAmount: number;
  paid: number;
  pending: number;
}

export function useCommissionsManagement() {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedCommission, setSelectedCommission] = useState<Commission | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchCommissions();
  }, [refreshKey]);

  const fetchCommissions = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (typeFilter !== "all") params.append("type", typeFilter);
      if (statusFilter !== "all") params.append("status", statusFilter);

      const url = `/api/commissions${params.toString() ? `?${params.toString()}` : ""}`;
      const data = await apiFetchJson<Commission[]>(url);
      setCommissions(data);
    } catch (error) {
      toast.error("Error al cargar comisiones");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, typeFilter, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, statusFilter, itemsPerPage]);

  const filteredCommissions = useMemo(() => {
    let filtered = commissions;

    // Apply additional client-side filtering if needed
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((commission) =>
        commission.id.toLowerCase().includes(term) ||
        commission.saleId?.toLowerCase().includes(term) ||
        commission.sellerName?.toLowerCase().includes(term)
      );
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((commission) =>
        commission.status === statusFilter
      );
    }

    return filtered;
  }, [commissions, searchTerm, statusFilter]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredCommissions.length / itemsPerPage));
  }, [filteredCommissions.length, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedCommissions = useMemo(() => {
    return filteredCommissions.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredCommissions, currentPage, itemsPerPage]);

  const stats = useMemo((): CommissionStats => {
    const total = commissions.length;
    const totalAmount = commissions.reduce((sum, c) => sum + c.amount, 0);
    const paid = commissions.filter((c) => c.status === "paid").length;
    const pending = commissions.filter((c) => c.status === "pending").length;
    return { total, totalAmount, paid, pending };
  }, [commissions]);

  const handleNew = useCallback(() => {
    setSelectedCommission(null);
    setCreateDialogOpen(true);
  }, []);

  const handlePayment = useCallback((commission: Commission) => {
    setSelectedCommission(commission);
    setPaymentDialogOpen(true);
  }, []);

  const handleCreateSuccess = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
    setSelectedCommission(null);
    setCreateDialogOpen(false);
  }, []);

  const handlePaymentSuccess = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
    setSelectedCommission(null);
    setPaymentDialogOpen(false);
  }, []);

  const emptyMessage = searchTerm || typeFilter !== "all" || statusFilter !== "all"
    ? "No se encontraron comisiones con los filtros aplicados"
    : "No hay comisiones registradas";

  return {
    // Data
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
    
    // Setters
    setSearchTerm,
    setTypeFilter,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setPaymentDialogOpen,
    setSelectedCommission,
    setCreateDialogOpen,
    
    // Handlers
    handleNew,
    handlePayment,
    handleCreateSuccess,
    handlePaymentSuccess,
  };
}
