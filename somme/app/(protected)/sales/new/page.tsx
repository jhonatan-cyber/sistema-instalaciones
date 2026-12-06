"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { SaleFormContent } from "@/components/sales/sale-form-content";
import { useAuth } from "@/lib/auth-context";
import { useCashStatus } from "@/hooks/use-cash-status";
import { invalidateDashboardQueries } from "@/lib/query-keys";
import { salesKeys } from "@/hooks/use-sales-data";
import { apiFetchJson } from "@/lib/api-config";
import type { Sale } from "@/lib/types";
import { toast } from "sonner";

export default function NewSalePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const duplicateId = searchParams.get("duplicate");
  const [sourceSale, setSourceSale] = useState<Sale | null>(null);
  const [loadingSource, setLoadingSource] = useState(!!duplicateId);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { cashStatus, loading: cashLoading } = useCashStatus();

  useEffect(() => {
    if (!duplicateId) return;
    let active = true;
    setLoadingSource(true);
    apiFetchJson<Sale>(`/api/sales/${duplicateId}`)
      .then((sale) => {
        if (active) setSourceSale(sale);
      })
      .catch(() => {
        toast.error("No se pudo cargar la venta para duplicarla");
        router.replace("/sales");
      })
      .finally(() => {
        if (active) setLoadingSource(false);
      });
    return () => {
      active = false;
    };
  }, [duplicateId, router]);

  async function handleSuccess() {
    // La venta recién creada cambia las métricas del dashboard: invalidar
    // stats, charts y financial para que re-fetchen con datos frescos
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: salesKeys.lists(),
        refetchType: "all",
      }),
      invalidateDashboardQueries(queryClient),
    ]);
    router.replace("/sales");
    router.refresh();
  }

  function handleCancel() {
    router.back();
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {duplicateId ? "Duplicar Venta" : "Nueva Venta"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {duplicateId
              ? "Revisa los datos y registra una venta nueva"
              : "Completa los datos para registrar la venta"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Indicador de estado de caja */}
          {user?.branchId && user.branchId !== "none" && (
            <div className="flex items-center gap-2">
              {cashLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              ) : cashStatus.isOpen ? (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500/20 dark:bg-green-500/30 rounded-full border border-green-500/50">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-xs font-medium text-green-700 dark:text-green-400">
                    Caja Abierta
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 dark:bg-red-500/30 rounded-full border border-red-500/50">
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  <span className="text-xs font-medium text-red-700 dark:text-red-400">
                    Caja Cerrada
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Botón de atrás */}
          <Button
            variant="ghost"
            onClick={handleCancel}
            className="rounded-full"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Atrás
          </Button>
        </div>
      </div>

      {/* Form Content */}
      {loadingSource ? (
        <div
          className="flex min-h-64 items-center justify-center"
          role="status"
        >
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          <span className="sr-only">Cargando venta</span>
        </div>
      ) : (
        <SaleFormContent
          sale={sourceSale}
          isDuplicate={!!duplicateId}
          quotation={null}
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
