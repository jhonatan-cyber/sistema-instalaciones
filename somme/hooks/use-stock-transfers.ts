import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { apiFetchJson } from "@/lib/api-config";

export interface StockTransferItem {
  id: string;
  productId: string;
  catalogProductId: string;
  quantity: number;
  product: {
    name: string;
    code: string;
  };
}

export interface StockTransfer {
  id: string;
  fromBranchId: string;
  toBranchId: string;
  status?: string;
  fromBranch: { name: string };
  toBranch: { name: string };
  userId: string;
  user: { firstName: string; lastName: string };
  notes?: string;
  createdAt: string;
  items: StockTransferItem[];
}

export function useStockTransfers() {
  const [transfers, setTransfers] = useState<StockTransfer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchTransfers = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiFetchJson<StockTransfer[]>("/api/stock-transfers");
      setTransfers(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error("Error al cargar transferencias");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransfers();
  }, [fetchTransfers, refreshKey]);

  const handleNew = () => setFormOpen(true);
  
  const handleSuccess = () => {
    setRefreshKey(prev => prev + 1);
    setFormOpen(false);
  };

  const totalItemsMoved = transfers.reduce(
    (sum, transfer) => sum + transfer.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  );

  const uniqueBranches = new Set(
    transfers.flatMap((transfer) => [transfer.fromBranch?.name, transfer.toBranch?.name]).filter(Boolean),
  ).size;

  const latestTransferAt = transfers[0]?.createdAt ?? null;

  return {
    transfers,
    isLoading,
    formOpen,
    totalTransfers: transfers.length,
    totalItemsMoved,
    uniqueBranches,
    latestTransferAt,
    setFormOpen,
    handleNew,
    handleSuccess,
    refreshTransfers: () => setRefreshKey(prev => prev + 1)
  };
}
