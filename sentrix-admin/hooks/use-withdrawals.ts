import { useState, useCallback } from "react";
import { Withdrawal } from "@/lib/types";
import { WithdrawalFormData, WithdrawalUpdateData } from "@/modules/withdrawals/application/validations/withdrawal";
import { toast } from "sonner";
import { apiFetchJson } from "@/lib/api-config";

interface UseWithdrawalsReturn {
  withdrawals: Withdrawal[];
  total: number;
  isLoading: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  fetchWithdrawals: (page?: number, limit?: number) => Promise<void>;
  createWithdrawal: (data: WithdrawalFormData) => Promise<boolean>;
  updateWithdrawal: (id: string, data: WithdrawalUpdateData) => Promise<boolean>;
}

export function useWithdrawals(): UseWithdrawalsReturn {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchWithdrawals = useCallback(async (page = 1, limit = 50) => {
    setIsLoading(true);
    try {
      const result = await apiFetchJson<{
        data: Withdrawal[];
        pagination: { total: number };
      }>(`/api/withdrawals?page=${page}&limit=${limit}`);
      setWithdrawals(result.data);
      setTotal(result.pagination.total);
    } catch (error) {
      toast.error("Error", {
        description:
          error instanceof Error
            ? error.message
            : "No se pudieron cargar los retiros",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createWithdrawal = async (data: WithdrawalFormData) => {
    setIsCreating(true);
    try {
      await apiFetchJson("/api/withdrawals", {
        method: "POST",
        body: JSON.stringify(data),
      });

      toast.success("Éxito", {
        description: "Retiro registrado correctamente",
      });

      await fetchWithdrawals();
      return true;
    } catch (error) {
      toast.error("Error", {
        description:
          error instanceof Error
            ? error.message
            : "Error al registrar el retiro",
      });
      return false;
    } finally {
      setIsCreating(false);
    }
  };

  const updateWithdrawal = async (id: string, data: WithdrawalUpdateData) => {
    setIsUpdating(true);
    try {
      await apiFetchJson(`/api/withdrawals/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });

      toast.success("Éxito", {
        description: "Retiro actualizado correctamente",
      });

      await fetchWithdrawals();
      return true;
    } catch (error) {
      toast.error("Error", {
        description:
          error instanceof Error
            ? error.message
            : "Error al actualizar el retiro",
      });
      return false;
    } finally {
      setIsUpdating(false);
    }
  };

  return {
    withdrawals,
    total,
    isLoading,
    isCreating,
    isUpdating,
    fetchWithdrawals,
    createWithdrawal,
    updateWithdrawal,
  };
}
