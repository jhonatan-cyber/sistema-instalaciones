"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import { useProductSearch } from "@/hooks/use-product-search";
import { useSaleDraft } from "@/hooks/use-sale-draft";
import type { Sale, Quotation, Product } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, FileText, Trash2 } from "lucide-react";
import { SaleFormProvider } from "./use-sale-form-context";
import { ClientSection } from "./form-sections/ClientSection";
import { BranchSection } from "./form-sections/BranchSection";
import { ItemsSection } from "./form-sections/ItemsSection";
import { SummarySection } from "./form-sections/SummarySection";
import { useSaleFormLogic } from "./use-sale-form-logic";
import type { SaleFormData } from "./use-sale-form-logic";
import { Form } from "@/components/ui/form";
import { toast } from "sonner";
import { getProductForBranch } from "./sale-product-utils";

// Re-export types for backward compatibility
export type { SaleFormData, SaleItemForm } from "./use-sale-form-logic";

function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "hace un momento";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours}h`;
  return "hace más de 24h";
}

interface SaleFormContentProps {
  sale: Sale | null;
  isDuplicate?: boolean;
  quotation?: Quotation | null;
  onSuccess: () => void;
  onCancel?: () => void;
}

export function SaleFormContent({
  sale,
  isDuplicate = false,
  quotation,
  onSuccess,
  onCancel,
}: SaleFormContentProps) {
  const { user } = useAuth();
  const {
    form,
    fields,
    isSubmitting,
    setIsSubmitting,
    clients,
    branches,
    openCashBranchIds,
    clientOpen,
    setClientOpen,
    productOpen,
    setProductOpen,
    selectedClient,
    setSelectedClient,
    isManualClient,
    setIsManualClient,
    isAdmin,
    subtotal,
    tax,
    total,
    fetchClients,
    fetchBranches,
    fetchOpenCashBranches,
    handleClientSelect,
    handleProductSelect,
    handleAddItem,
    handleRemoveItem,
    addProductToCart,
    validateStock,
    onSubmit,
    setValidateProducts,
  } = useSaleFormLogic({ sale, isDuplicate, quotation, onSuccess, user });

  // ─── Auto-draft persistence (only for new sales, not editing) ────────

  const draftHook = useSaleDraft({
    userId: user?.id,
    isEditing: !!sale && !isDuplicate,
  });
  const { _restoreSignal } = draftHook as ReturnType<typeof useSaleDraft> & {
    _restoreSignal: number;
  };

  // Use ref to access latest draft hook without re-subscribing the effect
  const draftHookRef = useRef(draftHook);
  draftHookRef.current = draftHook;

  // Track whether form has been initialized so we don't save defaults as draft
  const [formInitialized, setFormInitialized] = useState(false);

  useEffect(() => {
    const warnUnsaved = (event: BeforeUnloadEvent) => {
      if (!form.formState.isDirty || isSubmitting) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warnUnsaved);
    return () => window.removeEventListener("beforeunload", warnUnsaved);
  }, [form.formState.isDirty, isSubmitting]);

  // Auto-save form state to draft via subscription (no extra re-renders)
  useEffect(() => {
    if (formInitialized) return;
    const subscription = form.watch((value) => {
      draftHookRef.current.saveDraft(value as SaleFormData);
    });
    return () => subscription.unsubscribe();
  }, [form, formInitialized]);

  // Mark form as initialized once the first data load completes
  useEffect(() => {
    if (formInitialized) return;
    if (sale || quotation || clients.length > 0) {
      // Small delay to ensure form.reset() has run
      const timer = setTimeout(() => setFormInitialized(true), 100);
      return () => clearTimeout(timer);
    }
  }, [sale, quotation, clients.length, formInitialized]);

  // Restore draft into form when user clicks "Restaurar"
  useEffect(() => {
    if (_restoreSignal <= 0 || !draftHook.draft) return;
    const d = draftHook.draft;

    setIsManualClient(d.data.isManualClient || false);
    if (d.data.clientId) {
      const found = clients.find((c) => c.id === d.data.clientId);
      if (found) setSelectedClient(found);
    }
    form.reset(d.data);
    toast.success("Borrador restaurado", {
      description: d.label
        ? `Venta para ${d.label}`
        : "Se recuperó el borrador previo",
    });
  }, [_restoreSignal]);

  // Wrap onSubmit to clear draft after success
  const handleSubmit = async (data: SaleFormData) => {
    await onSubmit(data);
    // If onSubmit succeeded (no toast.error), clear draft
    // We clear it optimistically since onSuccess redirects away
    if (!sale || isDuplicate) {
      draftHook.clearDraft();
    }
  };

  const selectedBranchId = form.watch("branchId");
  const {
    searchQuery: productSearchQuery,
    setSearchQuery: setProductSearchQuery,
    products: searchedProducts,
    isLoading: productsLoading,
    error: productsError,
  } = useProductSearch({
    branchId: selectedBranchId || undefined,
    grouped: true,
    limit: 50,
    enabled: !!selectedBranchId && selectedBranchId !== "none",
  });

  const availableProducts = searchedProducts;

  // Update products for stock validation in submit
  useEffect(() => {
    setValidateProducts(availableProducts);
  }, [availableProducts, setValidateProducts]);

  const filteredProducts = useMemo(() => {
    if (isAdmin && !selectedBranchId) return [];
    // Use the same branch value that drives the API request. For non-admins this
    // field is populated from the authenticated user's assigned branch.
    const branchToFilter = selectedBranchId;
    if (!branchToFilter || branchToFilter === "none") return [];
    if (!openCashBranchIds.includes(branchToFilter)) return [];
    return availableProducts.filter((ficha) => {
      const branchProduct = getProductForBranch(ficha, branchToFilter);
      return (
        !!branchProduct &&
        branchProduct.active !== false &&
        branchProduct.stock > 0
      );
    });
  }, [availableProducts, selectedBranchId, openCashBranchIds, isAdmin]);

  useEffect(() => {
    fetchClients();
    fetchBranches();
    fetchOpenCashBranches();
  }, []);

  const hasDraft = draftHook.hasDraft;
  const draft = draftHook.draft;

  const contextValue = {
    form,
    user,
    sale,
    quotation,
    clients,
    branches,
    fields,
    openCashBranchIds,
    isAdmin,
    isManualClient,
    setIsManualClient,
    selectedClient,
    setSelectedClient,
    clientOpen,
    setClientOpen,
    productOpen,
    setProductOpen,
    productSearchQuery,
    setProductSearchQuery,
    productsLoading,
    productsError,
    filteredProducts,
    availableProducts,
    subtotal,
    tax,
    total,
    handleAddItem,
    handleRemoveItem,
    handleProductSelect,
    handleClientSelect,
  };

  return (
    <SaleFormProvider value={contextValue}>
      <Form {...form}>
        <form
          id="sale-form"
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-5 pb-8"
        >
          {/* Draft restoration banner */}
          {hasDraft && draft && !sale && (
            <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                  Borrador encontrado
                </p>
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  {draft.label
                    ? `Venta para ${draft.label}`
                    : "Se encontró un borrador de venta anterior"}
                  {" · Guardado hace "}
                  {formatTimeAgo(draft.savedAt)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => draftHook.discardDraft()}
                  className="rounded-full text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/50"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Descartar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => draftHook.restoreDraft()}
                  className="rounded-full bg-amber-600 hover:bg-amber-700 text-white"
                >
                  <FileText className="h-3.5 w-3.5 mr-1" />
                  Restaurar
                </Button>
              </div>
            </div>
          )}

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0 space-y-5">
              <div className="space-y-6 pb-6">
                <ClientSection />
                <BranchSection />
              </div>
              <div className="border-t pt-6">
                <ItemsSection />
              </div>
              <section aria-label="Métodos de pago" className="border-t pt-6">
                <SummarySection section="payment" />
              </section>
            </div>
            <aside
              aria-label="Total y confirmación de la venta"
              className="sticky bottom-4 z-20 min-w-0 space-y-5 rounded-xl border bg-background p-5 shadow-lg xl:top-6 xl:bottom-auto"
            >
              <SummarySection section="total" />
              <div className="flex flex-col-reverse gap-3 border-t pt-5">
                {onCancel && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    className="h-11 w-full rounded-xl px-6"
                    disabled={isSubmitting}
                  >
                    Cancelar
                  </Button>
                )}
                <Button
                  type="submit"
                  className="h-12 w-full rounded-xl px-6 gap-2 font-semibold"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Guardando…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      {sale ? "Actualizar Venta" : "Confirmar Venta"}
                    </>
                  )}
                </Button>
              </div>
            </aside>
          </div>
        </form>
      </Form>
    </SaleFormProvider>
  );
}
