import { useState, useCallback } from "react";
import { StockEntryFormData } from "@/modules/stock-entries/application/validations/stock-entry";
import { toast } from "sonner";
import { apiFetchJson } from "@/lib/api-config";

interface StockEntry {
  id: string;
  date: string;
  productId: string;
  product: {
    id: string;
    name: string;
    code: string;
    stock: number;
  };
  quantity: number;
  reason: string;
  notes: string | null;
  userId: string;
  userName: string;
  branchId: string | null;
  branchName: string | null;
  createdAt: string;
}

interface UseStockEntriesReturn {
  stockEntries: StockEntry[];
  total: number;
  isLoading: boolean;
  isCreating: boolean;
  fetchStockEntries: (page?: number, limit?: number) => Promise<void>;
  createStockEntry: (data: StockEntryFormData) => Promise<boolean>;
}

export function useStockEntries(): UseStockEntriesReturn {
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const fetchStockEntries = useCallback(async (page = 1, limit = 50) => {
    setIsLoading(true);
    try {
      const result = await apiFetchJson<{
        data: StockEntry[];
        pagination: { total: number };
      }>(`/api/stock-entries?page=${page}&limit=${limit}`);
      setStockEntries(result.data);
      setTotal(result.pagination.total);
    } catch (error) {
      toast.error("Error", {
        description:
          error instanceof Error
            ? error.message
            : "No se pudieron cargar las entradas de stock",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createStockEntry = async (data: StockEntryFormData) => {
    setIsCreating(true);
    try {
      await apiFetchJson("/api/stock-entries", {
        method: "POST",
        body: JSON.stringify(data),
      });

      toast.success("Éxito", {
        description: "Entrada de stock registrada correctamente",
      });

      await fetchStockEntries();
      return true;
    } catch (error) {
      toast.error("Error", {
        description:
          error instanceof Error
            ? error.message
            : "Error al registrar la entrada de stock",
      });
      return false;
    } finally {
      setIsCreating(false);
    }
  };

  return {
    stockEntries,
    total,
    isLoading,
    isCreating,
    fetchStockEntries,
    createStockEntry,
  };
}
