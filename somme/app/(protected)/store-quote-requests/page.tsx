"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  Building2,
  Eye,
  FilePlus2,
  FileText,
  ExternalLink,
  Mail,
  MessageSquareText,
  Package2,
  PencilLine,
  Phone,
  Save,
  Search,
  ShieldCheck,
  User,
  Download,
  FileSpreadsheet,
} from "lucide-react";

import { NoPermission } from "@/components/common/no-permission";
import { QuotationDetailDialog } from "@/components/quotations/quotation-detail-dialog";
import { QuotationFormDialog } from "@/components/quotations/quotation-form-dialog";
import { QuoteRequestTimeline } from "@/components/quotations/quote-request-timeline";
import { usePermissions } from "@/hooks/use-permissions";
import { apiFetchJson } from "@/lib/api-config";
import { exportQuoteRequestsToExcel } from "@/lib/export/quote-requests-excel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { Quotation } from "@/lib/types";

type RawQuoteRequestStatus =
  | "new"
  | "in_progress"
  | "reviewing"
  | "quoted"
  | "contacted"
  | "closed"
  | "rejected";

type QuoteRequestStatus = "new" | "in_progress" | "closed";

interface QuoteRequestItem {
  id: string;
  productId: string | null;
  productCatalogId: string | null;
  productCode: string | null;
  productName: string;
  productPhoto: string | null;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  notes: string | null;
}

interface QuoteRequestRecord {
  id: string;
  code: string;
  quotationId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  customerAddress: string | null;
  company: string | null;
  projectType: string;
  installationRequired: boolean;
  status: RawQuoteRequestStatus;
  source: string;
  notes: string | null;
  statusNotes: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: QuoteRequestItem[];
  processedBy: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
}

interface QuoteRequestsResponse {
  data: QuoteRequestRecord[];
  stats: Record<string, number>;
}

const STATUS_OPTIONS: Array<{ value: QuoteRequestStatus | "all"; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "new", label: "Nueva" },
  { value: "in_progress", label: "En gestión" },
  { value: "closed", label: "Cerrada" },
];

function normalizeStatus(status: RawQuoteRequestStatus): QuoteRequestStatus {
  if (status === "closed" || status === "rejected") return "closed";
  if (status === "in_progress" || status === "reviewing" || status === "quoted" || status === "contacted") {
    return "in_progress";
  }

  return "new";
}

// ponytail: local wrappers preserve 2-decimal and null-handling behavior
function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-BO", {
    style: "currency",
    currency: "BOB",
    minimumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string | null) {
  if (!value) return "Sin dato";
  return new Intl.DateTimeFormat("es-BO", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatProjectType(value: string) {
  if (value === "residential") return "Residencial";
  if (value === "industrial") return "Industrial";
  return "Comercial";
}

function getStatusMeta(status: RawQuoteRequestStatus | QuoteRequestStatus) {
  switch (normalizeStatus(status as RawQuoteRequestStatus)) {
    case "new":
      return {
        label: "Nueva",
        className: "border-sky-200 bg-sky-50 text-sky-700",
      };
    case "in_progress":
      return {
        label: "En gestión",
        className: "border-amber-200 bg-amber-50 text-amber-700",
      };
    case "closed":
    default:
      return {
        label: "Cerrada",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
  }
}

function StatsCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between p-5">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-3xl font-semibold">{value}</p>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="rounded-2xl bg-primary/10 p-3 text-primary">{icon}</div>
      </CardContent>
    </Card>
  );
}

export default function StoreQuoteRequestsPage() {
  const { canView, canEdit } = usePermissions();
  const canViewModule = canView("quotations");
  const canEditModule = canEdit("quotations");

  const [requests, setRequests] = useState<QuoteRequestRecord[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<QuoteRequestStatus | "all">("all");
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<QuoteRequestRecord | null>(null);
  const [statusDraft, setStatusDraft] = useState<QuoteRequestStatus>("new");
  const [statusNotesDraft, setStatusNotesDraft] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [quotationFormOpen, setQuotationFormOpen] = useState(false);
  const [quotationDetailOpen, setQuotationDetailOpen] = useState(false);
  const [linkedQuotation, setLinkedQuotation] = useState<Quotation | null>(null);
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
      const message = error instanceof Error ? error.message : "No se pudieron cargar las solicitudes.";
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
        error instanceof Error ? error.message : "No se pudo actualizar la solicitud.";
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

  const handleQuotationSuccess = async () => {
    setQuotationFormOpen(false);

    if (!selectedRequest) return;

    const normalizedCurrentStatus = normalizeStatus(selectedRequest.status);
    if (normalizedCurrentStatus === "new") {
      const mergedNotes = statusNotesDraft.trim()
        ? `${statusNotesDraft.trim()}\nCotización formal generada desde el módulo.`
        : "Cotización formal generada desde el módulo.";

      const updated = await persistRequestStatus(
        selectedRequest.id,
        "in_progress",
        mergedNotes,
      );

      if (updated) {
        setSelectedRequest(updated);
        setStatusDraft("in_progress");
        setStatusNotesDraft(updated.statusNotes ?? mergedNotes);
      }
    }
  };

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
        error instanceof Error ? error.message : "No se pudo abrir la cotización.";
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
        filename: `solicitudes-cotizacion-${new Date().toISOString().split('T')[0]}`
      });
      
      toast.success(`Archivo exportado: ${result.filename}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error al exportar a Excel";
      toast.error(message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          title="Solicitudes"
          value={totals.total}
          subtitle="Total registradas"
          icon={<FileText className="h-5 w-5" />}
        />
        <StatsCard
          title="Nuevas"
          value={totals.newCount}
          subtitle="Pendientes de primera accion"
          icon={<MessageSquareText className="h-5 w-5" />}
        />
        <StatsCard
          title="Seguimiento"
          value={totals.activeFollowUp}
          subtitle="Solicitudes en gestión comercial"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StatsCard
          title="Cerradas"
          value={totals.closedCount}
          subtitle="Solicitudes completadas"
          icon={<Package2 className="h-5 w-5" />}
        />
      </div>

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar por codigo, cliente, email o empresa"
                  className="pl-10"
                />
              </div>
              <Button type="submit" disabled={isLoading || isRefreshing}>
                Buscar
              </Button>
            </form>

            <div className="flex w-full gap-3 lg:w-auto">
              <Select
                value={statusFilter}
                onValueChange={(value) => setStatusFilter(value as QuoteRequestStatus | "all")}
              >
                <SelectTrigger className="w-full lg:w-[220px]">
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={() => void loadRequests()}
                disabled={isLoading || isRefreshing}
              >
                {isRefreshing ? "Actualizando..." : "Actualizar"}
              </Button>

              <Button
                variant="outline"
                onClick={handleExportToExcel}
                disabled={isLoading || isExporting || requests.length === 0}
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                {isExporting ? "Exportando..." : "Exportar Excel"}
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Codigo</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Proyecto</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                      Cargando solicitudes...
                    </TableCell>
                  </TableRow>
                ) : requests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                      No hay solicitudes con los filtros actuales.
                    </TableCell>
                  </TableRow>
                ) : (
                  requests.map((request) => {
                    const statusMeta = getStatusMeta(request.status);
                    const itemsCount = request.items.reduce(
                      (total, item) => total + item.quantity,
                      0,
                    );

                    return (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium">{request.code}</TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="font-medium">{request.customerName}</p>
                            <p className="text-xs text-muted-foreground">
                              {request.company || request.customerEmail}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <p>{formatProjectType(request.projectType)}</p>
                            <p className="text-xs text-muted-foreground">
                              {request.installationRequired ? "Con instalacion" : "Solo productos"}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="font-medium">{itemsCount} unidades</p>
                            <p className="text-xs text-muted-foreground">
                              {request.items.length} productos
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={statusMeta.className}>
                            {statusMeta.label}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(request.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedRequest(request)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            Ver
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <ModalLayout
        open={Boolean(selectedRequest)}
        onOpenChange={(open) => {
          if (!open) setSelectedRequest(null);
        }}
        title={selectedRequest ? `Solicitud ${selectedRequest.code}` : "Solicitud"}
        description="Detalle comercial, productos incluidos y seguimiento interno."
        maxWidth="4xl"
        footerStyle="none"
        actions={[
          {
            label: "Cerrar",
            variant: "outline",
            onClick: () => setSelectedRequest(null),
          },
          ...(canEditModule
            ? [
                ...(selectedRequest?.quotationId
                  ? [
                      {
                        label: isLoadingQuotation ? "Abriendo..." : "Ver cotización / PDF",
                        variant: "outline" as const,
                        onClick: () => void handleOpenLinkedQuotation(),
                        disabled: isLoadingQuotation,
                      },
                    ]
                  : []),
                {
                  label: "Generar cotización",
                  variant: "outline" as const,
                  onClick: () => setQuotationFormOpen(true),
                },
                {
                  label: isSaving ? "Guardando..." : "Guardar estado",
                  onClick: handleStatusUpdate,
                  disabled: isSaving,
                  className: "bg-green-600 hover:bg-green-700 text-white",
                },
              ]
            : []),
        ]}
      >
        {selectedRequest ? (
          <div className="space-y-6">
            <div className="flex items-center justify-end gap-2">
              {selectedRequest.quotationId ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => void handleOpenLinkedQuotation()}
                      disabled={isLoadingQuotation}
                      className="rounded-full"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Ver cotización / PDF</TooltipContent>
                </Tooltip>
              ) : null}

              {canEditModule ? (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setQuotationFormOpen(true)}
                        className="rounded-full"
                      >
                        {selectedRequest.quotationId ? (
                          <PencilLine className="h-4 w-4" />
                        ) : (
                          <FilePlus2 className="h-4 w-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {selectedRequest.quotationId ? "Editar / regenerar cotización" : "Generar cotización"}
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        onClick={handleStatusUpdate}
                        disabled={isSaving}
                        size="icon"
                        className="rounded-full bg-green-600 text-white hover:bg-green-700"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {isSaving ? "Guardando..." : "Guardar estado"}
                    </TooltipContent>
                  </Tooltip>
                </>
              ) : null}
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Card>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <User className="h-4 w-4" />
                    <span className="text-xs uppercase tracking-wide">Cliente</span>
                  </div>
                  <p className="font-semibold">{selectedRequest.customerName}</p>
                  <p className="text-sm text-muted-foreground">{selectedRequest.customerEmail}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedRequest.customerPhone || "Sin telefono"}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="h-4 w-4" />
                    <span className="text-xs uppercase tracking-wide">Empresa</span>
                  </div>
                  <p className="font-semibold">{selectedRequest.company || "No especificada"}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatProjectType(selectedRequest.projectType)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {selectedRequest.installationRequired ? "Requiere instalacion" : "Sin instalacion"}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Package2 className="h-4 w-4" />
                    <span className="text-xs uppercase tracking-wide">Totales</span>
                  </div>
                  <p className="font-semibold">
                    {selectedRequest.items.reduce((total, item) => total + item.quantity, 0)} unidades
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {selectedRequest.items.length} productos
                  </p>
                  <p className="text-sm font-medium">
                    {formatCurrency(
                      selectedRequest.items.reduce((total, item) => total + item.subtotal, 0),
                    )}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <FileText className="h-4 w-4" />
                    <span className="text-xs uppercase tracking-wide">Seguimiento</span>
                  </div>
                  <p className="font-semibold">{formatDate(selectedRequest.createdAt)}</p>
                  <p className="text-sm text-muted-foreground">
                    Ultimo cambio: {formatDate(selectedRequest.processedAt)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Responsable:{" "}
                    {selectedRequest.processedBy
                      ? `${selectedRequest.processedBy.firstName} ${selectedRequest.processedBy.lastName}`
                      : "Sin asignar"}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
              <Card>
                <CardContent className="space-y-4 p-5">
                  <div>
                    <h3 className="font-semibold">Productos solicitados</h3>
                    <p className="text-sm text-muted-foreground">
                      Snapshot de la solicitud recibida desde el ecommerce.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {selectedRequest.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 rounded-2xl border p-4 md:flex-row md:items-start md:justify-between"
                      >
                        <div className="space-y-1">
                          <p className="font-medium">{item.productName}</p>
                          <p className="text-xs text-muted-foreground">
                            Codigo: {item.productCode || "Sin codigo"}
                          </p>
                          {item.notes ? (
                            <p className="text-sm text-muted-foreground">{item.notes}</p>
                          ) : null}
                        </div>

                        <div className="space-y-1 text-sm md:text-right">
                          <p>
                            <span className="text-muted-foreground">Cantidad:</span> {item.quantity}
                          </p>
                          <p>
                            <span className="text-muted-foreground">Unitario:</span>{" "}
                            {formatCurrency(item.unitPrice)}
                          </p>
                          <p className="font-semibold">{formatCurrency(item.subtotal)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card>
                  <CardContent className="space-y-4 p-5">
                    <div>
                      <h3 className="font-semibold">Contacto y contexto</h3>
                      <p className="text-sm text-muted-foreground">
                        Datos capturados desde la solicitud.
                      </p>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="flex items-start gap-2">
                        <Mail className="mt-0.5 h-4 w-4 text-muted-foreground" />
                        <span>{selectedRequest.customerEmail}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                        <span>{selectedRequest.customerPhone || "Sin telefono"}</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <Building2 className="mt-0.5 h-4 w-4 text-muted-foreground" />
                        <span>{selectedRequest.company || "Sin empresa"}</span>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-muted/40 p-4 text-sm text-muted-foreground">
                      {selectedRequest.customerAddress || "Sin direccion de instalacion registrada."}
                    </div>

                    <div className="rounded-2xl bg-muted/40 p-4 text-sm text-muted-foreground">
                      {selectedRequest.notes || "Sin notas generales."}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-4 p-5">
                    <div>
                      <h3 className="font-semibold">Estado interno</h3>
                      <p className="text-sm text-muted-foreground">
                        Gestion comercial desde el dashboard.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Select
                        value={statusDraft}
                        onValueChange={(value) => setStatusDraft(value as QuoteRequestStatus)}
                        disabled={!canEditModule || isSaving}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.filter((option) => option.value !== "all").map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Textarea
                        value={statusNotesDraft}
                        onChange={(event) => setStatusNotesDraft(event.target.value)}
                        placeholder="Notas de seguimiento, respuesta enviada, condiciones cotizadas..."
                        rows={5}
                        disabled={!canEditModule || isSaving}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        ) : null}
      </ModalLayout>

      {/* Línea de tiempo - mostrada fuera del modal */}
      {selectedRequest && (
        <QuoteRequestTimeline 
          request={selectedRequest} 
          className="mt-6" 
        />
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
