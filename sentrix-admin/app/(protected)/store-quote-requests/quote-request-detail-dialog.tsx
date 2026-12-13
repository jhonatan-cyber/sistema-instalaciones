import {
  Building2,
  ExternalLink,
  FilePlus2,
  FileText,
  Mail,
  Package2,
  PencilLine,
  Phone,
  Save,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ModalLayout } from "@/components/ui/modal-layout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type {
  QuoteRequestRecord,
  QuoteRequestStatus,
} from "./quote-requests-model";
import {
  formatCurrency,
  formatDate,
  formatProjectType,
  STATUS_OPTIONS,
} from "./quote-requests-model";

export function QuoteRequestDetailDialog({
  canEdit,
  isLoadingQuotation,
  isSaving,
  onClose,
  onCreateQuotation,
  onOpenLinkedQuotation,
  onSaveStatus,
  onStatusChange,
  onStatusNotesChange,
  request,
  statusDraft,
  statusNotesDraft,
}: {
  canEdit: boolean;
  isLoadingQuotation: boolean;
  isSaving: boolean;
  onClose: () => void;
  onCreateQuotation: () => void;
  onOpenLinkedQuotation: () => void;
  onSaveStatus: () => void;
  onStatusChange: (status: QuoteRequestStatus) => void;
  onStatusNotesChange: (notes: string) => void;
  request: QuoteRequestRecord | null;
  statusDraft: QuoteRequestStatus;
  statusNotesDraft: string;
}) {
  return (
    <ModalLayout
      open={Boolean(request)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={request ? `Solicitud ${request.code}` : "Solicitud"}
      description="Detalle comercial, productos incluidos y seguimiento interno."
      maxWidth="4xl"
      footerStyle="none"
      actions={[
        {
          label: "Cerrar",
          variant: "outline",
          onClick: onClose,
        },
        ...(canEdit
          ? [
              ...(request?.quotationId
                ? [
                    {
                      label: isLoadingQuotation
                        ? "Abriendo..."
                        : "Ver cotización / PDF",
                      variant: "outline" as const,
                      onClick: onOpenLinkedQuotation,
                      disabled: isLoadingQuotation,
                    },
                  ]
                : []),
              {
                label: "Generar cotización",
                variant: "outline" as const,
                onClick: onCreateQuotation,
              },
              {
                label: isSaving ? "Guardando..." : "Guardar estado",
                onClick: onSaveStatus,
                disabled: isSaving,
                className: "bg-green-600 hover:bg-green-700 text-white",
              },
            ]
          : []),
      ]}
    >
      {request ? (
        <div className="space-y-6">
          <div className="flex items-center justify-end gap-2">
            {request.quotationId ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Ver cotización o PDF"
                    onClick={onOpenLinkedQuotation}
                    disabled={isLoadingQuotation}
                    className="rounded-full"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Ver cotización / PDF</TooltipContent>
              </Tooltip>
            ) : null}

            {canEdit ? (
              <>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={
                        request.quotationId
                          ? "Editar o regenerar cotización"
                          : "Generar cotización"
                      }
                      onClick={onCreateQuotation}
                      className="rounded-full"
                    >
                      {request.quotationId ? (
                        <PencilLine className="h-4 w-4" />
                      ) : (
                        <FilePlus2 className="h-4 w-4" />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {request.quotationId
                      ? "Editar / regenerar cotización"
                      : "Generar cotización"}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      aria-label="Guardar estado"
                      onClick={onSaveStatus}
                      disabled={isSaving}
                      size="icon"
                      className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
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
                  <span className="text-xs uppercase tracking-wide">
                    Cliente
                  </span>
                </div>
                <p className="font-semibold">{request.customerName}</p>
                <p className="text-sm text-muted-foreground">
                  {request.customerEmail}
                </p>
                <p className="text-sm text-muted-foreground">
                  {request.customerPhone || "Sin telefono"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building2 className="h-4 w-4" />
                  <span className="text-xs uppercase tracking-wide">
                    Proyecto
                  </span>
                </div>
                <p className="font-semibold">
                  {request.company || "No especificada"}
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatProjectType(request.projectType)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {request.installationRequired
                    ? "Requiere instalacion"
                    : "Sin instalacion"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Package2 className="h-4 w-4" />
                  <span className="text-xs uppercase tracking-wide">
                    Totales
                  </span>
                </div>
                <p className="font-semibold">
                  {request.items.reduce(
                    (total, item) => total + item.quantity,
                    0,
                  )}{" "}
                  unidades
                </p>
                <p className="text-sm text-muted-foreground">
                  {request.items.length} productos
                </p>
                <p className="text-sm font-medium">
                  {formatCurrency(
                    request.items.reduce(
                      (total, item) => total + item.subtotal,
                      0,
                    ),
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <FileText className="h-4 w-4" />
                  <span className="text-xs uppercase tracking-wide">
                    Seguimiento
                  </span>
                </div>
                <p className="font-semibold">{formatDate(request.createdAt)}</p>
                <p className="text-sm text-muted-foreground">
                  Ultimo cambio: {formatDate(request.processedAt)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Responsable:{" "}
                  {request.processedBy
                    ? `${request.processedBy.firstName} ${request.processedBy.lastName}`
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
                  {request.items.map((item) => (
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
                          <p className="text-sm text-muted-foreground">
                            {item.notes}
                          </p>
                        ) : null}
                      </div>
                      <div className="space-y-1 text-sm md:text-right">
                        <p>
                          <span className="text-muted-foreground">
                            Cantidad:
                          </span>{" "}
                          {item.quantity}
                        </p>
                        <p>
                          <span className="text-muted-foreground">
                            Unitario:
                          </span>{" "}
                          {formatCurrency(item.unitPrice)}
                        </p>
                        <p className="font-semibold">
                          {formatCurrency(item.subtotal)}
                        </p>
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
                      <span>{request.customerEmail}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <span>{request.customerPhone || "Sin telefono"}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <Building2 className="mt-0.5 h-4 w-4 text-muted-foreground" />
                      <span>{request.company || "Sin empresa"}</span>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-muted/40 p-4 text-sm text-muted-foreground">
                    {request.customerAddress ||
                      "Sin direccion de instalacion registrada."}
                  </div>
                  <div className="rounded-2xl bg-muted/40 p-4 text-sm text-muted-foreground">
                    {request.notes || "Sin notas generales."}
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
                      onValueChange={(value) =>
                        onStatusChange(value as QuoteRequestStatus)
                      }
                      disabled={!canEdit || isSaving}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_OPTIONS.filter(
                          (option) => option.value !== "all",
                        ).map((option) => (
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
                      onChange={(event) =>
                        onStatusNotesChange(event.target.value)
                      }
                      placeholder="Notas de seguimiento, respuesta enviada, condiciones cotizadas..."
                      rows={5}
                      disabled={!canEdit || isSaving}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      ) : null}
    </ModalLayout>
  );
}
