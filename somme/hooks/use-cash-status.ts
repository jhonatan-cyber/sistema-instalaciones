import { useState, useEffect, useCallback } from "react";
import { apiFetchJson } from "@/lib/api-config";
import { useAuth } from "@/lib/auth-context";

interface CashStatus {
  isOpen: boolean;
  cashRecord?: {
    id: string;
    date: string;
    openingBalance: number;
    cashIncome: number;
    cashExpenses: number;
    closingBalance: number;
    notes?: string;
    userId: string;
    userName: string;
    branchId?: string;
    branchName?: string;
    openedAt: string;
  };
}

export function useCashStatus() {
  const { user } = useAuth();
  const [cashStatus, setCashStatus] = useState<CashStatus>({ isOpen: false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkCashStatus = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      let response;
      
      // Verificar si es administrador
      const isAdmin = user?.role?.toLowerCase() === 'admin' || user?.role?.toLowerCase() === 'administrador';
      
      if (isAdmin) {
        // Para administradores, verificar si hay CUALQUIER caja abierta globalmente
        response = await apiFetchJson<CashStatus>(`/api/cash-records/open`);
      } else if (user?.branchId && user.branchId !== "none") {
        // Para usuarios normales, verificar caja de su sucursal específica
        response = await apiFetchJson<CashStatus>(`/api/cash-records/open?branchId=${user.branchId}`);
      } else {
        // Usuario sin sucursal asignada
        setCashStatus({ isOpen: false });
        setLoading(false);
        return;
      }
      
      setCashStatus(response);
    } catch (err) {
      // Error checking cash status
      setError("Error al verificar estado de caja");
      setCashStatus({ isOpen: false });
    } finally {
      setLoading(false);
    }
  }, [user?.branchId, user?.role]);

  useEffect(() => {
    checkCashStatus();
  }, [checkCashStatus]); // Usar checkCashStatus como dependencia

  return {
    cashStatus,
    loading,
    error,
    refetch: checkCashStatus,
  };
}
