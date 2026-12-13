"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  FileText,
  MessageSquareText,
  Package2,
  ShieldCheck,
} from "lucide-react";

import { NoPermission } from "@/components/common/no-permission";
import { QuotationDetailDialog } from "@/components/quotations/quotation-detail-dialog";
import { QuotationFormDialog } from "@/components/quotations/quotation-form-dialog";
import { QuoteRequestTimeline } from "@/components/quotations/quote-request-timeline";
import { usePermissions } from "@/hooks/use-permissions";
import { apiFetchJson } from "@/lib/api-config";
import { exportQuoteRequestsToExcel } from "@/lib/export/quote-requests-excel";
import { StoreQuoteRequestStatsCard } from "./store-quote-request-stats-card";
import { normalizeStatus } from "./quote-requests-model";
import type {
  QuoteRequestRecord,
  QuoteRequestStatus,
  QuoteRequestsResponse,
} from "./quote-requests-model";
import { QuoteRequestDetailDialog } from "./quote-request-detail-dialog";
import { QuoteRequestList } from "./quote-request-list";
import type { Quotation } from "@/lib/types";

export default function StoreQuoteRequestsPage() {
  const { canView, canEdit } = usePermissions();
  const canViewModule = canView("quotations");
  const canEditModule = canEdit("quotations");

  const [requests, setRequests] = useState<QuoteRequestRecord[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<QuoteRequestStatus | "all">(
    "all",
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedRequest, setSelectedRequest] =
    useState<QuoteRequestRecord | null>(null);
  const [statusDraft, setStatusDraft] = useState<QuoteRequestStatus>("new");
  const [statusNotesDraft, setStatusNotesDraft] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [quotationFormOpen, setQuotationFormOpen] = useState(false);
  const [quotationDetailOpen, setQuotationDetailOpen] = useState(false);
  const [linkedQuotation, setLinkedQuotation] = useState<Quotation | null>(
    null,
  );
  const [isLoadingQuotation, setIsLoadingQuotation] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const loadRequests = async (silent = false) => {
    if (silent) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

      const response = await apiFetchJson<QuoteRequestsResponse>(
        `/api/store-admin/quote-requests${params.toString() ? `?${params.toString()}` : ""}`,
      );

      setRequests(response.data);
      setStats(response.stats ?? {});
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudieron cargar las solicitudes.";
      toast.error(message);
    } finally {
      if (silent) setIsRefreshing(false);
      else setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!canViewModule) return;
    void loadRequests();
  }, [canViewModule]);

  useEffect(() => {
    if (selectedRequest) {
      setStatusDraft(normalizeStatus(selectedRequest.status));
      setStatusNotesDraft(selectedRequest.statusNotes ?? "");
    }
  }, [selectedRequest]);

  const totals = useMemo(() => {
    const newCount = stats.new ?? 0;
    const activeFollowUp =
      (stats.in_progress ?? 0) +
      (stats.reviewing ?? 0) +
      (stats.quoted ?? 0) +
      (stats.contacted ?? 0);
    const closedCount = (stats.closed ?? 0) + (stats.rejected ?? 0);

    return {
      total: stats.total ?? requests.length,
      newCount,
      activeFollowUp,
      closedCount,
    };
  }, [requests.length, stats]);

  const handleSearchSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await loadRequests();
  };

  const persistRequestStatus = async (
    requestId: string,
    nextStatus: QuoteRequestStatus,
    nextStatusNotes: string,
    quotationId?: string | null,
  ) => {
    try {
      setIsSaving(true);
      const response = await apiFetchJson<{ data: QuoteRequestRecord }>(
        `/api/store-admin/quote-requests/${requestId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: nextStatus,
            statusNotes: nextStatusNotes,
            quotationId,
          }),
        },
      );

      setRequests((current) =>
        current.map((request) =>
          request.id === response.data.id ? response.data : request,
        ),
      );
      await loadRequests(true);
      return response.data;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo actualizar la solicitud.";
      toast.error(message);
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedRequest) return;

    const updated = await persistRequestStatus(
      selectedRequest.id,
      statusDraft,
      statusNotesDraft,
    );

    if (!updated) return;

    setSelectedRequest(updated);
    toast.success("Solicitud actualizada.");
  };

  const quotationDraft = useMemo(() => {
    if (!selectedRequest) return null;

    const requestAddress = selectedRequest.customerAddress?.trim();
    const requestNotes = selectedRequest.notes?.trim();
    const sourceNotes = [
      `Solicitud web: ${selectedRequest.code}`,
      `Origen: ${selectedRequest.source}`,
      requestNotes ? `Notas del cliente: ${requestNotes}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const installationDetail = selectedRequest.installationRequired
      ? [
          "Instalación requerida.",
          requestAddress ? `Dirección: ${requestAddress}` : null,
        ]
          .filter(Boolean)
          .join("\n")
      : requestAddress || "";

    return {
      clientName: selectedRequest.customerName,
      clientPhone: selectedRequest.customerPhone,
      installationDetail,
      notes: sourceNotes,
      items: selectedRequest.items.map((item) => ({
        productId: item.productId,
        productCatalogId: item.productCatalogId,
        productName: item.productName,
        quantity: item.quantity,
        price: item.unitPrice,
        subtotal: item.subtotal,
      })),
    };
  }, [selectedRequest]);

  if (!canViewModule) {
    return <NoPermission />;
  }

  const handleQuotationCreated = async (quotation?: Quotation) => {
    setQuotationFormOpen(false);

    if (!selectedRequest || !quotation) return;

    const normalizedCurrentStatus = normalizeStatus(selectedRequest.status);
    const mergedNotes = statusNotesDraft.trim()
      ? `${statusNotesDraft.trim()}\nCotización formal generada desde el módulo.`
      : "Cotización formal generada desde el módulo.";

    const updated = await persistRequestStatus(
      selectedRequest.id,
      normalizedCurrentStatus === "new" ? "in_progress" : statusDraft,
      mergedNotes,
      quotation.id,
    );

    if (updated) {
      setSelectedRequest(updated);
      setStatusDraft(normalizeStatus(updated.status));
      setStatusNotesDraft(updated.statusNotes ?? mergedNotes);
    }

    setLinkedQuotation(quotation);
    setQuotationDetailOpen(true);
  };

  const handleOpenLinkedQuotation = async () => {
    if (!selectedRequest?.quotationId) return;

    try {
      setIsLoadingQuotation(true);
      const quotation = await apiFetchJson<Quotation>(
        `/api/quotations/${selectedRequest.quotationId}`,
      );
      setLinkedQuotation(quotation);
      setQuotationDetailOpen(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo abrir la cotización.";
      toast.error(message);
    } finally {
      setIsLoadingQuotation(false);
    }
  };

  const handleExportToExcel = async () => {
    if (requests.length === 0) {
      toast.error("No hay solicitudes para exportar");
      return;
    }

    setIsExporting(true);

    try {
      const result = await exportQuoteRequestsToExcel({
        requests,
        includeItems: true,
        includeContactInfo: true,
        includeStatusHistory: false,
        filename: `solicitudes-cotizacion-${new Date().toISOString().split("T")[0]}`,
      });

      toast.success(`Archivo exportado: ${result.filename}`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Error al exportar a Excel";
      toast.error(message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StoreQuoteRequestStatsCard
          title="Solicitudes"
          value={totals.total}
          subtitle="Total registradas"
          icon={<FileText className="h-5 w-5" />}
        />
        <StoreQuoteRequestStatsCard
          title="Nuevas"
          value={totals.newCount}
          subtitle="Pendientes de primera accion"
          icon={<MessageSquareText className="h-5 w-5" />}
        />
        <StoreQuoteRequestStatsCard
          title="Seguimiento"
          value={totals.activeFollowUp}
          subtitle="Solicitudes en gestión comercial"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StoreQuoteRequestStatsCard
          title="Cerradas"
          value={totals.closedCount}
          subtitle="Solicitudes completadas"
          icon={<Package2 className="h-5 w-5" />}
        />
      </div>

      <QuoteRequestList
        isExporting={isExporting}
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        onExport={handleExportToExcel}
        onRefresh={() => void loadRequests()}
        onSearchChange={setSearch}
        onSearchSubmit={handleSearchSubmit}
        onSelectRequest={setSelectedRequest}
        onStatusChange={setStatusFilter}
        requests={requests}
        search={search}
        statusFilter={statusFilter}
      />

      <QuoteRequestDetailDialog
        canEdit={canEditModule}
        isLoadingQuotation={isLoadingQuotation}
        isSaving={isSaving}
        onClose={() => setSelectedRequest(null)}
        onCreateQuotation={() => setQuotationFormOpen(true)}
        onOpenLinkedQuotation={() => void handleOpenLinkedQuotation()}
        onSaveStatus={handleStatusUpdate}
        onStatusChange={setStatusDraft}
        onStatusNotesChange={setStatusNotesDraft}
        request={selectedRequest}
        statusDraft={statusDraft}
        statusNotesDraft={statusNotesDraft}
      />

      {selectedRequest && (
        <QuoteRequestTimeline request={selectedRequest} className="mt-6" />
      )}

      <QuotationFormDialog
        open={quotationFormOpen}
        onOpenChange={setQuotationFormOpen}
        quotation={null}
        initialData={quotationDraft}
        onSuccess={handleQuotationCreated}
      />

      <QuotationDetailDialog
        open={quotationDetailOpen}
        onOpenChange={setQuotationDetailOpen}
        quotation={linkedQuotation}
      />
    </div>
  );
}
