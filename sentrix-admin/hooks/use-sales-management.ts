import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { Sale } from "@/lib/types";
import { useSalesPaginated, useSalesStats, useSalesBranches, useDeleteSale, useCancelSale, fetchCompletedSalesForExport, salesKeys } from "@/hooks/use-sales-data";
import { toast } from "sonner";
import {
  getSalesEmptyMessage,
} from "@/hooks/sales/sales-management-helpers";
import { logger } from "@/lib/server/logger";
import { invalidateDashboardQueries } from "@/lib/query-keys";

function salesParam(name: string, fallback: string) {
  if (typeof window === "undefined" || window.location.pathname !== "/sales") return fallback;
  return new URLSearchParams(window.location.search).get(name) || fallback;
}

function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

export function useSalesManagement() {
  const [search, setSearch] = useState(() => salesParam("q", ""));
  const [statusFilter, setStatusFilter] = useState(() => salesParam("status", "all"));
  const [paymentMethodFilter, setPaymentMethodFilter] = useState(() => salesParam("payment", "all"));
  const [dateFilter, setDateFilter] = useState(() => salesParam("period", "all"));
  const [startDate, setStartDate] = useState(() => salesParam("from", ""));
  const [endDate, setEndDate] = useState(() => salesParam("to", ""));
  const [branchFilter, setBranchFilter] = useState(() => salesParam("branch", "all"));
  const [itemsPerPage, setItemsPerPage] = useState(() => Number(salesParam("size", "10")) || 10);
  const [currentPage, setCurrentPage] = useState(() => Number(salesParam("page", "1")) || 1);
  // Fase 11: debounce búsqueda (64) para evitar fetch en cada tecla
  const debouncedSearch = useDebouncedValue(search, 300)
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [saleToDelete, setSaleToDelete] = useState<Sale | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [saleToCancel, setSaleToCancel] = useState<Sale | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Fase 11: validar rango custom (68-69) — impedir end < start
  const isCustomRangeInvalid = dateFilter === "custom" && startDate && endDate && endDate < startDate

  // Fase 9: paginación server-side (51-54) — no descargar todas, pedir solo la página
  const { data: paginatedResult, isLoading, refetch: refetchSales } = useSalesPaginated({
    search: debouncedSearch,
    status: statusFilter,
    paymentMethod: paymentMethodFilter,
    dateFilter: isCustomRangeInvalid ? "all" : dateFilter,
    startDate: isCustomRangeInvalid ? undefined : startDate || undefined,
    endDate: isCustomRangeInvalid ? undefined : endDate || undefined,
    branchId: branchFilter,
    page: currentPage,
    limit: itemsPerPage,
  });
  const sales = paginatedResult?.data ?? []
  const pagination = paginatedResult?.pagination
  // Fase 10: estadísticas server-side con mismos filtros (no solo página visible)
  const { data: serverStats } = useSalesStats({
    search: debouncedSearch,
    status: statusFilter,
    paymentMethod: paymentMethodFilter,
    dateFilter: isCustomRangeInvalid ? "all" : dateFilter,
    startDate: isCustomRangeInvalid ? undefined : startDate || undefined,
    endDate: isCustomRangeInvalid ? undefined : endDate || undefined,
    branchId: branchFilter,
  });
  const { data: branches = [] } = useSalesBranches();
  const deleteSale = useDeleteSale();
  const cancelSale = useCancelSale();
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, paymentMethodFilter, dateFilter, branchFilter, itemsPerPage, startDate, endDate]);

  useEffect(() => {
    if (window.location.pathname !== "/sales") return;
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (paymentMethodFilter !== "all") params.set("payment", paymentMethodFilter);
    if (dateFilter !== "all") params.set("period", dateFilter);
    if (startDate) params.set("from", startDate);
    if (endDate) params.set("to", endDate);
    if (branchFilter !== "all") params.set("branch", branchFilter);
    params.set("size", String(itemsPerPage));
    params.set("page", String(currentPage));
    window.history.replaceState(null, "", `/sales?${params.toString()}`);
  }, [search, statusFilter, paymentMethodFilter, dateFilter, startDate, endDate, branchFilter, itemsPerPage, currentPage]);

  const totalPages = pagination?.totalPages ?? Math.max(1, Math.ceil((pagination?.total ?? sales.length) / itemsPerPage))
  const paginatedSales = sales

  // Si el servidor dice que hay menos páginas que current, corregir
  useEffect(() => {
    if (pagination && currentPage > pagination.totalPages) {
      setCurrentPage(Math.max(1, pagination.totalPages))
    }
  }, [pagination, currentPage])

  const stats = useMemo(() => {
    if (serverStats) {
      return {
        total: serverStats.totalSales,
        pending: serverStats.pendingSales,
        completed: serverStats.completedSales,
        cancelled: serverStats.cancelledSales,
        totalAmount: serverStats.totalSold,
        completedAmount: serverStats.totalCompleted,
        cancelledAmount: serverStats.totalCancelled,
      }
    }
    // Fallback mientras carga: calcular local (no ideal, pero evita flash vacío)
    return {
      total: sales.length,
      pending: sales.filter(s => s.status === "pendiente").length,
      completed: sales.filter(s => s.status === "completada").length,
      cancelled: sales.filter(s => s.status === "cancelada").length,
      totalAmount: sales.reduce((acc, s) => acc + Number(s.total), 0),
      completedAmount: sales.filter(s => s.status === "completada").reduce((acc, s) => acc + Number(s.total), 0),
      cancelledAmount: sales.filter(s => s.status === "cancelada").reduce((acc, s) => acc + Number(s.total), 0),
    }
  }, [serverStats, sales])

  const handleNew = useCallback(() => {
    // Navegar a la vista de nueva venta (página, no modal)
    setSelectedSale(null);
    router.push("/sales/new");
  }, [router]);

  const handleEdit = useCallback((sale: Sale) => {
    setSelectedSale(sale);
    setFormOpen(true);
  }, []);

  const handleView = useCallback((sale: Sale) => {
    setSelectedSale(sale);
    setDetailsOpen(true);
  }, []);

  const handleDelete = useCallback((sale: Sale) => {
    setSaleToDelete(sale);
    setDeleteDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!saleToDelete) return;

    try {
      await deleteSale.mutateAsync(saleToDelete.id);
      await refetchSales();
    } catch (error) {
      logger.error("Error deleting sale:", error);
    } finally {
      setDeleteDialogOpen(false);
      setSaleToDelete(null);
    }
  }, [deleteSale, refetchSales, saleToDelete]);

  const handleCancel = useCallback((sale: Sale) => {
    setSaleToCancel(sale);
    setCancelDialogOpen(true);
  }, []);

  const confirmCancel = useCallback(async (refundMethod?: string | null) => {
    if (!saleToCancel) return;

    try {
      await cancelSale.mutateAsync(saleToCancel.id, refundMethod ?? "efectivo");
      await refetchSales();
    } catch (error) {
      logger.error("Error cancelling sale:", error);
    } finally {
      setCancelDialogOpen(false);
      setSaleToCancel(null);
    }
  }, [cancelSale, refetchSales, saleToCancel]);

  const handleFormSuccess = useCallback(() => {
    // Invalidar lista y detalles para asegurar datos frescos
    queryClient.invalidateQueries({ queryKey: salesKeys.lists() });
    queryClient.invalidateQueries({ queryKey: salesKeys.details() });
    // Las métricas del dashboard cambian con cada venta: invalidar también
    // stats, charts y financial para que re-fetchen con datos frescos
    void invalidateDashboardQueries(queryClient);
    // Cerrar el detalle si está abierto para forzar obtención de datos frescos
    setDetailsOpen(false);
    setSelectedSale(null);
    setFormOpen(false);
  }, [queryClient]);

  const handleExport = useCallback(async () => {
    if (isCustomRangeInvalid) {
      toast.error("Corrige el rango de fechas antes de exportar.")
      return
    }

    setIsExporting(true)
    try {
      const completedSales = await fetchCompletedSalesForExport({
        search: debouncedSearch,
        paymentMethod: paymentMethodFilter,
        dateFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        branchId: branchFilter,
      })

      if (completedSales.length === 0) {
        toast.info("No hay ventas completadas para los filtros seleccionados.")
        return
      }

      const selectedBranch = branches.find((branch) => branch.id === branchFilter)
      const { exportCompletedSalesExcel } = await import("@/lib/export-completed-sales-excel")
      await exportCompletedSalesExcel(completedSales, {
        branchName: selectedBranch?.name || "Todas las sucursales",
      })
      toast.success(`${completedSales.length} ventas completadas exportadas.`)
    } catch (error) {
      logger.error("Error exporting completed sales:", error)
      toast.error("No se pudieron exportar las ventas completadas.")
    } finally {
      setIsExporting(false)
    }
  }, [branchFilter, branches, dateFilter, debouncedSearch, endDate, isCustomRangeInvalid, paymentMethodFilter, startDate])

  const emptyMessage = getSalesEmptyMessage({
    search,
    statusFilter,
    paymentMethodFilter,
    dateFilter,
    branchFilter,
  });

  return {
    // Data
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
    isExporting,

    // Setters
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
    setSelectedSale,
    setSaleToDelete,
    setDetailsOpen,
    setCancelDialogOpen,
    setSaleToCancel,

    // Handlers
    handleNew,
    handleEdit,
    handleView,
    handleDelete,
    confirmDelete,
    handleCancel,
    confirmCancel,
    handleFormSuccess,
    handleExport,
  };
}
