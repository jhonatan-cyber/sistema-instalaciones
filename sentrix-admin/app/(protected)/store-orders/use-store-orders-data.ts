"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { apiFetchJson } from "@/lib/api-config";
import type { StoreAdminOrder, PaymentStatus, OrdersResponse } from "./types";
import { normalizeOrder } from "./utils";

export function useStoreOrdersData() {
  const [orders, setOrders] = useState<StoreAdminOrder[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState("10");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<StoreAdminOrder | null>(null);
  const [processingOrder, setProcessingOrder] = useState<StoreAdminOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [shippingCost, setShippingCost] = useState(0);
  const [branchId, setBranchId] = useState("");
  const [branches, setBranches] = useState<Array<{ id: string; name: string; type: string }>>([]);
  const [branchStock, setBranchStock] = useState<Record<string, number>>({});
  const [isLoadingBranchStock, setIsLoadingBranchStock] = useState(false);
  const latestBranchStockRequestRef = useRef(0);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [confirmDialogConfig, setConfirmDialogConfig] = useState<{
    title: string;
    description: string;
    variant: "danger" | "warning";
    onConfirm: () => void | Promise<void>;
  } | null>(null);

  const itemsPerPageNumber = Number(itemsPerPage) || 10;
  const totalPages = Math.max(1, Math.ceil(orders.length / itemsPerPageNumber));
  const paginatedOrders = orders.slice(
    (currentPage - 1) * itemsPerPageNumber,
    currentPage * itemsPerPageNumber,
  );

  const loadOrders = async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;
    if (silent) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (search.trim()) {
        params.set("search", search.trim());
      }

      const query = params.toString();
      const response = await apiFetchJson<OrdersResponse>(
        `/api/store-admin/orders${query ? `?${query}` : ""}`,
      );

      setOrders((response.data ?? []).map(normalizeOrder));
      setStats(response.stats);
    } catch (error) {
      toast.error("No se pudieron cargar los pedidos web", {
        description:
          error instanceof Error ? error.message : "Intenta nuevamente",
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const loadBranches = async () => {
    try {
      const response = await apiFetchJson<Array<{ id: string; name: string; type: string }>>(
        "/api/store-admin/orders/branches",
      );
      setBranches(response || []);
    } catch (error) {
      toast.error("No se pudieron cargar las sucursales", {
        description: error instanceof Error ? error.message : "Intenta nuevamente",
      });
    }
  };

  const loadBranchStock = async (selectedBranchId: string, items: Array<{ productId?: string; productCatalogId?: string }>) => {
    if (!selectedBranchId || items.length === 0) {
      setBranchStock({});
      setIsLoadingBranchStock(false);
      return;
    }
    const requestId = latestBranchStockRequestRef.current + 1;
    latestBranchStockRequestRef.current = requestId;
    setIsLoadingBranchStock(true);
    try {
      const productIds = Array.from(
        new Set(
          items
            .map((item) => item.productCatalogId || item.productId)
            .filter(Boolean),
        ),
      );
      if (productIds.length === 0) {
        setBranchStock({});
        return;
      }

      const response = await apiFetchJson<Array<{ productId: string; stock: number }>>(
        `/api/inventory/stock?branchId=${selectedBranchId}&productIds=${productIds.join(",")}`,
      );
      
      const stockMap: Record<string, number> = Object.fromEntries(
        productIds.map((productId) => [productId, 0]),
      );
      (response || []).forEach((item) => {
        stockMap[item.productId] = item.stock;
      });
      if (latestBranchStockRequestRef.current === requestId) {
        setBranchStock(stockMap);
      }
    } catch (error) {
      if (latestBranchStockRequestRef.current === requestId) {
        toast.error("No se pudo cargar el stock de la sucursal", {
          description: error instanceof Error ? error.message : "Intenta nuevamente",
        });
        setBranchStock({});
      }
    } finally {
      if (latestBranchStockRequestRef.current === requestId) {
        setIsLoadingBranchStock(false);
      }
    }
  };

  useEffect(() => {
    void loadOrders();
    void loadBranches();
  }, [statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [itemsPerPage, statusFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!processingOrder || !branchId) {
      setBranchStock({});
      setIsLoadingBranchStock(false);
      return;
    }

    void loadBranchStock(branchId, processingOrder.items);
  }, [branchId, processingOrder]);

  const handleQuickStatusUpdate = async (
    orderId: string,
    paymentStatus: PaymentStatus,
  ) => {
    setUpdatingOrderId(orderId);
    try {
      await apiFetchJson(`/api/store-admin/orders/${orderId}/payment-status`, {
        method: "PATCH",
        body: JSON.stringify({
          paymentStatus,
        }),
      });

      toast.success("Estado de pago actualizado");
      await loadOrders({ silent: true });
    } catch (error) {
      toast.error("No se pudo actualizar el estado", {
        description:
          error instanceof Error ? error.message : "Intenta nuevamente",
      });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return {
    orders,
    stats,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    itemsPerPage,
    setItemsPerPage,
    isLoading,
    isRefreshing,
    updatingOrderId,
    setUpdatingOrderId,
    selectedOrder,
    setSelectedOrder,
    processingOrder,
    setProcessingOrder,
    paymentMethod,
    setPaymentMethod,
    shippingCost,
    setShippingCost,
    branchId,
    setBranchId,
    branches,
    branchStock,
    setBranchStock,
    isLoadingBranchStock,
    setIsLoadingBranchStock,
    confirmDialogOpen,
    setConfirmDialogOpen,
    confirmDialogConfig,
    setConfirmDialogConfig,
    itemsPerPageNumber,
    totalPages,
    paginatedOrders,
    loadOrders,
    handleQuickStatusUpdate,
  };
}
