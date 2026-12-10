"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Badge } from "@/components/ui/badge";
import {
  Calendar,
  Clock,
  User,
  Phone,
  MapPin,
  Package,
  CheckCircle,
  Wrench,
  MessageSquare,
  Camera,
  ClipboardList,
  AlertTriangle,
} from "lucide-react";
import type { Sale } from "@/lib/types";
import { formatDate as formatGlobalDate } from "@/lib/format-utils";
import { formatCurrency } from "@/lib/format-utils";
import { InstallationPrint, openPrintWindow } from "./installation-print";
import { CompleteInstallationDialog } from "./complete-installation-dialog";
import { useAuth } from "@/lib/auth-context";
import { logger } from "@/lib/server/logger";
import {
  getInstallationStatusColor,
  getInstallationStatusIcon,
  getInstallationStatusLabel,
  isInstallationInfoPending,
  isInstallationInProgress,
  isInstallationTerminal,
} from "./installation-status";

type SaleKitItem = {
  name?: string;
  description?: string;
  features: Array<string | { text?: string }>;
  components: Array<string | { name?: string }>;
  warranty?: string;
  quantity?: number;
  unitPrice: number;
  kit: {
    code?: string;
    name?: string;
    description?: string;
    features: Array<string | { text?: string }>;
    components: Array<string | { name?: string }>;
    warranty?: string;
  };
};

type UsedProductView = {
  productId: string;
  name?: string;
  quantity: number;
  code?: string;
};

interface InstallationDetailsDialogProps {
  sale: Sale | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateStatus?: (
    saleId: string,
    status: string,
    saleData?: {
      items: { productId: string; quantity: number; price: number }[];
      discount: number;
      iva: number;
      paymentMethod: string;
      installationDetails: string;
    },
  ) => void;
  onSchedule?: (saleId: string) => void;
  onRequestCancel?: (sale: Sale) => void;
}

function getInstallationPhotoUrls(sale: Sale): string[] {
  const visitPhotos = sale.serviceType === "technical_visit"
    ? [...(sale.completionNotes?.matchAll(/\/api\/uploads\/files\/warranties\/[a-zA-Z0-9._-]+/g) ?? [])]
        .map(([url]) => url)
    : []
  return [...new Set([sale.warrantyPhotoUrl, ...visitPhotos].filter((url): url is string => Boolean(url)))]
}

export function InstallationDetailsDialog({
  sale,
  open,
  onOpenChange,
  onUpdateStatus,
  onRequestCancel,
}: InstallationDetailsDialogProps) {
  const { user } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);

 
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    if (printRef.current) openPrintWindow(printRef.current);
  };

  const handleDownloadPDF = async () => {
    if (!sale || !printRef.current) return;
    try {
      toast.loading("Generando PDF...");

      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import("jspdf"),
        import("html2canvas"),
      ]);

      const iframe = document.createElement("iframe");
      iframe.style.position = "absolute";
      iframe.style.top = "-9999px";
      iframe.style.left = "0";
      iframe.style.width = "210mm";
      iframe.style.minHeight = "297mm";
      iframe.style.border = "none";
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentWindow?.document;
      if (!iframeDoc) {
        throw new Error("No se pudo crear el iframe para generar el PDF");
      }

      // Clonar el contenido de la Orden de Servicio (trae sus pdfStyles inline)
      const clone = printRef.current.cloneNode(true) as HTMLElement;
      clone.classList.remove("hidden");
      clone.classList.add("block");

      iframeDoc.open();
      iframeDoc.write(`
        <!DOCTYPE html>
        <html>
          <head>
            ${Array.from(document.querySelectorAll("link[rel='stylesheet']"))
              .map((l) => l.outerHTML)
              .join("")}
            <style>
              * { box-sizing: border-box; margin: 0; padding: 0; }
              body { margin: 0; padding: 0; background: #fff; }
              @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
            </style>
          </head>
          <body>${clone.outerHTML}</body>
        </html>
      `);
      iframeDoc.close();

      const images = iframeDoc.querySelectorAll("img");
      await Promise.all(
        Array.from(images).map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
          });
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 500));

      const canvas = await html2canvas(iframeDoc.body, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 794,
      });

      // Repartir todo el contenido en las hojas necesarias SIN encoger,
      // conservando toda la informacion y dejando margen superior/inferior.
      const pageWidth = 210;
      const pageHeight = 297;
      const marginTop = 15;
      const marginBottom = 15;
      const usableHeight = pageHeight - marginTop - marginBottom;
      const chunkHeight = Math.round((canvas.height * usableHeight) / pageWidth);
      const pageCount = Math.max(1, Math.ceil(canvas.height / chunkHeight));
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      for (let i = 0; i < pageCount; i++) {
        if (i > 0) pdf.addPage();
        const chunk = document.createElement("canvas");
        chunk.width = canvas.width;
        chunk.height = chunkHeight;
        const ctx = chunk.getContext("2d");
        if (!ctx) continue;
        ctx.drawImage(
          canvas,
          0,
          i * chunkHeight,
          canvas.width,
          chunkHeight,
          0,
          0,
          chunk.width,
          chunk.height,
        );
        pdf.addImage(
          chunk.toDataURL("image/png"),
          "PNG",
          0,
          marginTop,
          pageWidth,
          usableHeight,
        );
      }

      pdf.save(`Orden-Servicio-${sale.id.slice(-8).toUpperCase()}.pdf`);
      document.body.removeChild(iframe);
      toast.dismiss();
      toast.success("PDF descargado correctamente");
    } catch {
      toast.dismiss();
      toast.error("Error al generar el PDF");
    }
  };
 
  // Debug: Log the sale data when dialog opens
  useEffect(() => {
    if (open && sale) {
      logger.info("InstallationDetailsDialog - sale data", { sale });
      logger.info("InstallationDetailsDialog - usedProducts", { usedProducts: sale.usedProducts });
      logger.info("InstallationDetailsDialog - warrantyPhotoUrl", { warrantyPhotoUrl: sale.warrantyPhotoUrl });
      logger.info("InstallationDetailsDialog - installationStatus", { installationStatus: sale.installationStatus });
    }
  }, [open, sale]);

  if (!sale) return null;

  const saleKits = sale.kits as SaleKitItem[] | undefined;

  // Verificar si el usuario puede finalizar esta instalación
  const canCompleteInstallation = () => {
    if (!user) return false;

    // Administradores pueden finalizar cualquier instalación
    const isAdmin =
      user.role?.toLowerCase() === "admin" ||
      user.role?.toLowerCase() === "administrador";
    if (isAdmin) return true;

    // Técnicos solo pueden finalizar instalaciones donde están asignados
    if (sale.installers && sale.installers.length > 0) {
      return sale.installers.some((installer) => installer.id === user.id);
    }

    // Si no hay instaladores asignados, verificar por installerName (legacy)
    if (sale.installerName && user.firstName && user.lastName) {
      const userFullName = `${user.firstName} ${user.lastName}`;
      return sale.installerName.includes(userFullName);
    }

    return false;
  };

  const getStatusColor = (status: string) => getInstallationStatusColor(status);

  const getStatusIcon = (status: string) => {
    const StatusIcon = getInstallationStatusIcon(status);
    return <StatusIcon className="h-3.5 w-3.5" />;
  };

  const getStatusLabel = (status: string) => getInstallationStatusLabel(status);

  const handleCompleteInstallation = async (data: {
    products: {
      productId: string;
      name: string;
      code: string;
      availableQuantity: number;
      selectedQuantity: number;
    }[];
    notes: string;
    warrantyPhoto?: File;
  }) => {
    if (!onUpdateStatus) return;

    // Verificar permisos antes de proceder
    if (!canCompleteInstallation()) {
      logger.warn("Usuario sin permisos intentando completar instalación");
      return;
    }

    setShowCompleteDialog(false);
    setIsUpdating(true);
    try {
      // Convertir productos seleccionados al formato esperado por la API
      const saleData = {
        items: data.products.map((product) => ({
          productId: product.productId,
          quantity: product.selectedQuantity,
          price: 0, // Default price since it's not provided by the dialog
        })),
        discount: 0,
        iva: 0,
        paymentMethod: "efectivo",
        installationDetails: data.notes || sale.installationDetails || "",
      };

      await onUpdateStatus(sale.id, "completada", saleData);
    } finally {
      setIsUpdating(false);
    }
  };



  const workScopeSection = (
    <>
      {sale.workToDo && (
        <section className="space-y-3 sm:space-y-4">
          <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
            <ClipboardList className="h-4 w-4" />
            Trabajos a Realizar
          </h3>
          <div className="bg-muted/30 p-3 sm:p-4 rounded-md text-xs sm:text-sm border whitespace-pre-wrap">
            {sale.workToDo}
          </div>
        </section>
      )}

      {sale.extraChargesApplicable && (
        <section className="space-y-3 sm:space-y-4">
          <h3 className="flex items-center gap-2 font-semibold text-amber-600 border-b pb-2 text-sm sm:text-base">
            <AlertTriangle className="h-4 w-4" />
            Aviso de Cobro Extra
          </h3>
          <div className="bg-amber-50 dark:bg-amber-950/30 p-3 sm:p-4 rounded-md text-xs sm:text-sm border border-amber-300 dark:border-amber-800">
            Cualquier trabajo o material adicional fuera del presupuesto será cotizado y cobrado
            por separado.
            {sale.extraChargesNote && (
              <span className="block mt-1 font-medium whitespace-pre-wrap">
                {sale.extraChargesNote}
              </span>
            )}
          </div>
        </section>
      )}
    </>
  );

  return (
    <>
      <ModalLayout
        open={open}
        onOpenChange={onOpenChange}
        title={
          sale.serviceType === "technical_visit"
            ? `Servicio Técnico #${sale.id.slice(-8).toUpperCase()}`
            : `Instalación #${sale.id.slice(-8).toUpperCase()}`
        }
        description={
          sale.serviceType === "technical_visit"
            ? "Detalles completos del servicio técnico programado"
            : "Detalles completos de la programación y servicio"
        }
        icon={
          sale.serviceType === "technical_visit" ? (
            <Wrench className="h-5 w-5" />
          ) : (
            <Package className="h-5 w-5" />
          )
        }
        maxWidth="6xl"
        height="auto"
        headerStyle="gradient"
        headerColor="primary"
        footerStyle="centered"
        actions={[
          {
            label: "Imprimir",
            onClick: handlePrint,
            className:
              "min-w-[120px] bg-primary hover:bg-primary/90 text-primary-foreground rounded-full w-full sm:w-auto",
          },
          {
            label: "Exportar a PDF",
            onClick: handleDownloadPDF,
            className:
              "min-w-[120px] bg-slate-700 hover:bg-slate-800 text-white rounded-full w-full sm:w-auto",
          },
          {
            label: "Cerrar",
            onClick: () => onOpenChange(false),
            className:
              "min-w-[120px] bg-primary hover:bg-primary/90 rounded-full w-full sm:w-auto",
          },
          ...(onRequestCancel &&
          canCompleteInstallation() &&
          !isInstallationTerminal(sale.installationStatus)
            ? [
                {
                  label: "Cancelar",
                  onClick: () => {
                    logger.info("🚨 Botón cancelar clickeado en detalle");
                    if (onRequestCancel) onRequestCancel(sale);
                    onOpenChange(false); // Cerrar el detalle para que el confirm se vea bien
                  },
                  disabled: isUpdating,
                  className:
                    "min-w-[120px] bg-red-600 hover:bg-red-700 text-white rounded-full w-full sm:w-auto",
                },
              ]
            : []),
        ]}
      >
        <div className="space-y-4 sm:space-y-6 md:space-y-8">
          {/* Status Badge */}
          <div className="flex justify-center">
            <Badge
              variant="outline"
              className={`px-3 py-2 text-sm font-medium ${getStatusColor(
                sale.installationStatus || "pendiente",
              )}`}
            >
              <div className="flex items-center gap-2">
                {getStatusIcon(sale.installationStatus || "pendiente")}
                <span>
                  {getStatusLabel(sale.installationStatus || "pendiente")}
                </span>
              </div>
            </Badge>
          </div>

          {/* Solo mostrar información específica si está pendiente */}
          {isInstallationInfoPending(sale.installationStatus) ? (
            <>
              {/* Grid de Información en 2 Columnas para Pendientes */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                {/* Columna Izquierda: Información del Cliente */}
                <section className="space-y-3 sm:space-y-4">
                  <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
                    <User className="h-4 w-4" /> Información del Cliente
                  </h3>
                  <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                    {/* Nombre completo */}
                    <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-start gap-2">
                      <span className="text-muted-foreground text-xs sm:text-sm">
                        Nombre:
                      </span>
                      <span className="font-medium text-xs sm:text-sm">
                        {sale.client?.firstName && sale.client?.lastName
                          ? `${sale.client.firstName} ${sale.client.lastName}`
                          : sale.clientName || "No especificado"}
                      </span>
                    </div>

                    {/* Teléfono */}
                    <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-start gap-2">
                      <span className="text-muted-foreground flex items-center gap-1 text-xs sm:text-sm">
                        <Phone className="h-3 w-3" /> Teléfono:
                      </span>
                      <span className="break-all text-xs sm:text-sm">
                        {sale.client?.phone ||
                          sale.clientPhone ||
                          "No especificado"}
                      </span>
                    </div>

                    {/* Dirección completa */}
                    <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-start gap-2">
                      <span className="text-muted-foreground flex items-center gap-1 text-xs sm:text-sm">
                        <MapPin className="h-3 w-3" /> Dirección:
                      </span>
                      <span className="wrap-break-word text-xs sm:text-sm">
                        {sale.client?.address ||
                          sale.clientAddress ||
                          "No especificada"}
                      </span>
                    </div>
                  </div>
                </section>

                {/* Columna Derecha: Información de Instalación */}
                <section className="space-y-3 sm:space-y-4">
                  <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
                    {sale.serviceType === "technical_visit" ? (
                      <>
                        <Wrench className="h-4 w-4" /> Información de Servicio
                      </>
                    ) : (
                      <>
                        <Wrench className="h-4 w-4" /> Información de
                        Instalación
                      </>
                    )}
                  </h3>
                  <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                    {/* Fecha */}
                    <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
                      <span className="text-muted-foreground text-xs sm:text-sm">
                        Fecha:
                      </span>
                      <div className="flex items-center gap-2 font-medium">
                        <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
                        <span className="truncate text-xs sm:text-sm">
                          {sale.installationScheduledAt
                            ? formatGlobalDate(
                                new Date(sale.installationScheduledAt),
                              )
                            : "No programada"}
                        </span>
                      </div>
                    </div>

                    {/* Horario */}
                    <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
                      <span className="text-muted-foreground text-xs sm:text-sm">
                        Horario:
                      </span>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
                        <span className="font-medium text-xs sm:text-sm">
                          {sale.timeStart && sale.timeEnd
                            ? `${sale.timeStart} a ${sale.timeEnd}`
                            : sale.shift
                              ? sale.shift === "morning"
                                ? "08:00 - 12:00"
                                : "14:00 - 18:00"
                              : "No especificado"}
                        </span>
                      </div>
                    </div>

                    {/* Turno */}
                    {sale.shift && (
                      <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
                        <span className="text-muted-foreground text-xs sm:text-sm">
                          Turno:
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-xs sm:text-sm">
                            {sale.shift === "morning"
                              ? "Mañana (8:00 - 12:00)"
                              : "Tarde (14:00 - 18:00)"}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Vehículo */}
                    {sale.vehicle && (
                      <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
                        <span className="text-muted-foreground text-xs sm:text-sm">
                          Vehículo:
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate text-xs sm:text-sm">
                            {`${sale.vehicle.placa} - ${sale.vehicle.marca} ${sale.vehicle.modelo}`}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Técnicos/Operadores */}
                    {(sale.installers?.length || sale.vehicle?.operators?.length || sale.installerName) && (
                      <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-start gap-2">
                        <span className="text-muted-foreground text-xs sm:text-sm">
                          Técnicos:
                        </span>
                        <div className="flex flex-col gap-1">
                          {sale.installers && sale.installers.length > 0 ? (
                            sale.installers.map((installer) => (
                              <span
                                key={installer.id}
                                className="font-medium text-xs sm:text-sm"
                              >
                                {installer.firstName} {installer.lastName}
                              </span>
                            ))
                          ) : sale.vehicle?.operators &&
                            sale.vehicle.operators.length > 0 ? (
                            sale.vehicle.operators.map((operator) => (
                              <span
                                key={operator.id}
                                className="font-medium text-xs sm:text-sm"
                              >
                                {operator.firstName} {operator.lastName}
                              </span>
                            ))
                          ) : (
                            <span className="font-medium text-xs sm:text-sm">
                              {sale.installerName}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Precio de Instalación */}
                    <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr] lg:grid-cols-[100px_1fr] items-center gap-2">
                      <span className="text-muted-foreground text-xs sm:text-sm">
                        {sale.serviceType === "technical_visit"
                          ? "Costo:"
                          : "Precio:"}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-emerald-600 text-xs sm:text-sm">
                          {formatCurrency(Number(sale.installationCost || 0))}
                        </span>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

              {/* Kits de Instalación (si tiene) */}
              {/* Kits de Instalación (Detalle Completo Sincronizado - Dark Mode Ready) */}
              {saleKits && saleKits.length > 0 && (
                <section className="space-y-4">
                  <h3 className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 border-b pb-2 text-sm sm:text-base uppercase tracking-tight border-slate-200 dark:border-slate-800">
                    <Package className="h-4 w-4 text-primary" /> 
                    {sale.serviceType === "technical_visit" ? "Equipos de Servicio" : "Kits y Equipamiento Programado"}
                  </h3>
                  <div className="space-y-4">
                    {saleKits.map((item, index: number) => (
                      <div
                        key={index}
                        className="flex flex-col p-4 rounded-xl border bg-slate-50/50 dark:bg-slate-900/40 shadow-sm transition-all hover:shadow-md border-slate-200 dark:border-slate-800"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="space-y-1">
                            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                              {item.name || item.kit?.name || "Kit no especificado"}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                              {item.kit?.code ? `Código: ${item.kit.code} • ` : ""}Precio unitario: {formatCurrency(item.unitPrice)}
                            </p>
                          </div>
                          <Badge variant="default" className="bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 font-bold px-3 py-1 text-sm rounded-full border-none">
                            x{item.quantity}
                          </Badge>
                        </div>

                        {/* Ficha Técnica UI Sincronizada - Dark Mode */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200/60 dark:border-slate-800/60">
                          <div className="space-y-2">
                            {(item.description || item.kit?.description) && (
                              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
                                "{item.description || item.kit.description}"
                              </p>
                            )}
                            {(item.features || item.kit?.features) && Array.isArray(item.features || item.kit.features) && (
                              <div className="space-y-1">
                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Características:</p>
                                <ul className="grid grid-cols-1 gap-1">
                                  {(item.features || item.kit.features).slice(0, 6).map((f, fi: number) => (
                                    <li key={fi} className="text-xs text-slate-900 dark:text-slate-200 flex items-center gap-2 font-medium">
                                      <div className="h-1 w-1 rounded-full bg-primary" /> {typeof f === 'string' ? f : f.text}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                          <div className="space-y-3 bg-white/60 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200/40 dark:border-slate-700/40">
                            {(item.warranty || item.kit?.warranty) && (
                              <div>
                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Garantía Somme:</p>
                                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-sm">
                                  <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                  {item.warranty || item.kit.warranty} {item.warranty ? "" : "Año"}
                                </div>
                              </div>
                            )}
                            {(item.components || item.kit?.components) && Array.isArray(item.components || item.kit.features) && (
                              <div>
                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Equipamiento Incluido:</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(item.components || item.kit.components).map((c, ci: number) => (
                                    <span key={ci} className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md font-semibold border border-slate-200 dark:border-slate-700">
                                      {typeof c === 'string' ? c : c.name}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Trabajos a realizar + aviso cobro extra */}
              {workScopeSection}

              {/* Descripción/Notas del servicio - Ancho completo */}
              {(sale.installationDetails ||
                (sale.serviceType === "technical_visit" &&
                  (sale.technicalDescription || sale.technicalDiagnosis))) && (
                <section className="space-y-3 sm:space-y-4">
                  {/* Motivo del servicio técnico (si existe) */}
                  {sale.serviceType === "technical_visit" &&
                    sale.technicalDescription && (
                      <>
                        <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
                          <MessageSquare className="h-4 w-4" />
                          Motivo del Servicio Técnico
                        </h3>
                        <div className="bg-blue-50 dark:bg-blue-950/30 p-3 sm:p-4 rounded-md text-xs sm:text-sm border border-blue-200 dark:border-blue-800">
                          {sale.technicalDescription}
                        </div>
                      </>
                    )}

                  {sale.serviceType === "technical_visit" && sale.technicalDiagnosis && (
                    <>
                      <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
                        <ClipboardList className="h-4 w-4" />
                        Diagnóstico y checklist
                      </h3>
                      <div className="bg-amber-50 dark:bg-amber-950/30 p-3 sm:p-4 rounded-md text-xs sm:text-sm border border-amber-200 dark:border-amber-800 whitespace-pre-wrap">
                        {sale.technicalDiagnosis}
                      </div>
                    </>
                  )}

                  {/* Notas del servicio (si existen) */}
                  {sale.installationDetails && (
                    <>
                      <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
                        <MessageSquare className="h-4 w-4" />
                        {sale.serviceType === "technical_visit"
                          ? "Notas del Servicio Técnico"
                          : "Notas de Instalación"}
                      </h3>
                      <div className="bg-muted/30 p-3 sm:p-4 rounded-md text-xs sm:text-sm border">
                        {sale.installationDetails}
                      </div>
                    </>
                  )}
                </section>
              )}
            </>
          ) : (
            <>
              {/* Vista completa para otros estados */}
              {/* Grid de Información Principal */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8">
                {/* Columna Izquierda: Cliente */}
                <section className="space-y-3 sm:space-y-4">
                  <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
                    <User className="h-4 w-4" /> Información del Cliente
                  </h3>
                  <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                    {/* Nombre completo */}
                    <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
                      <span className="text-muted-foreground flex items-center gap-1">
                        Nombre:
                      </span>
                      <span className="font-medium">
                        {sale.client?.firstName && sale.client?.lastName
                          ? `${sale.client.firstName} ${sale.client.lastName}`
                          : sale.clientName || "No especificado"}
                      </span>
                    </div>

                    {/* Teléfono */}
                    <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" /> Teléfono:
                      </span>
                      <span className="break-all">
                        {sale.client?.phone ||
                          sale.clientPhone ||
                          "No especificado"}
                      </span>
                    </div>

                    {/* CI/Cédula */}
                    {sale.client?.ci && (
                      <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
                        <span className="text-muted-foreground flex items-center gap-1">
                          CI:
                        </span>
                        <span>{sale.client.ci}</span>
                      </div>
                    )}

                    {/* Dirección completa */}
                    <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> Dirección:
                      </span>
                      <span className="wrap-break-word">
                        {sale.client?.address ||
                          sale.clientAddress ||
                          "No especificada"}
                      </span>
                    </div>
                  </div>
                </section>

                {/* Columna Derecha: Detalles Técnicos */}
                <section className="space-y-3 sm:space-y-4">
                  <h3 className="flex items-center gap-2 font-semibold text-primary border-b pb-2 text-sm sm:text-base">
                    <Wrench className="h-4 w-4" /> Detalles Técnicos
                  </h3>
                  <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                    <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">Fecha:</span>
                      <div className="flex items-center gap-2 font-medium">
                        <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
                        <span className="truncate">
                          {sale.installationScheduledAt
                            ? formatGlobalDate(
                                new Date(sale.installationScheduledAt),
                              )
                            : "No programada"}
                        </span>
                      </div>
                    </div>

                    {/* Horario */}
                    {(sale.timeStart || sale.timeEnd || sale.shift) && (
                      <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Horario:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {sale.timeStart && sale.timeEnd
                              ? `${sale.timeStart} a ${sale.timeEnd}`
                              : sale.shift
                                ? sale.shift === "morning"
                                  ? "08:00 - 12:00"
                                  : "14:00 - 18:00"
                                : "No especificado"}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Turno */}
                    {sale.shift && (
                      <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Turno:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {sale.shift === "morning"
                              ? "Mañana (8:00 - 12:00)"
                              : "Tarde (14:00 - 18:00)"}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Vehículo */}
                    {sale.vehicle && (
                      <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
                        <span className="text-muted-foreground">Vehículo:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">
                            {`${sale.vehicle.placa} - ${sale.vehicle.marca} ${sale.vehicle.modelo}`}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Operadores */}
                    {(sale.installers?.length || sale.vehicle?.operators?.length || sale.installerName) && (
                      <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-start gap-2">
                        <span className="text-muted-foreground">Técnicos:</span>
                        <div className="flex flex-col gap-1">
                          {sale.installers && sale.installers.length > 0 ? (
                            sale.installers.map((installer) => (
                              <span
                                key={installer.id}
                                className="font-medium text-sm"
                              >
                                {installer.firstName} {installer.lastName}
                              </span>
                            ))
                          ) : sale.vehicle?.operators &&
                            sale.vehicle.operators.length > 0 ? (
                            sale.vehicle.operators.map((operator) => (
                              <span
                                key={operator.id}
                                className="font-medium text-sm"
                              >
                                {operator.firstName} {operator.lastName}
                              </span>
                            ))
                          ) : (
                            <span className="font-medium">
                              {sale.installerName}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Precio de Instalación */}
                    <div className="grid grid-cols-[80px_1fr] sm:grid-cols-[100px_1fr] items-center gap-2">
                      <span className="text-muted-foreground">
                        {sale.serviceType === "technical_visit"
                          ? "Costo:"
                          : "Precio:"}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-emerald-600">
                          {formatCurrency(Number(sale.installationCost || 0))}
                        </span>
                      </div>
                    </div>

                    {sale.installationDetails && (
                      <div className="mt-2 sm:mt-3">
                        <span className="text-muted-foreground block mb-1 sm:mb-1.5 text-[10px] sm:text-xs uppercase tracking-wide">
                          {sale.serviceType === "technical_visit"
                            ? "Notas de servicio:"
                            : "Notas de instalación:"}
                        </span>
                        <div className="bg-muted/30 p-2 sm:p-3 rounded-md text-xs sm:text-sm border">
                          {sale.installationDetails}
                        </div>
                      </div>
                    )}

                    {/* Descripción del servicio técnico */}
                    {sale.serviceType === "technical_visit" &&
                      sale.technicalDescription && (
                        <div className="mt-2 sm:mt-3">
                          <span className="text-muted-foreground block mb-1 sm:mb-1.5 text-[10px] sm:text-xs uppercase tracking-wide">
                            Descripción del servicio:
                          </span>
                          <div className="bg-blue-50 dark:bg-blue-950/30 p-2 sm:p-3 rounded-md text-xs sm:text-sm border border-blue-200 dark:border-blue-800">
                            {sale.technicalDescription}
                          </div>
                        </div>
                      )}

                    {sale.serviceType === "technical_visit" && sale.technicalDiagnosis && (
                      <div className="mt-2 sm:mt-3">
                        <span className="text-muted-foreground block mb-1 sm:mb-1.5 text-[10px] sm:text-xs uppercase tracking-wide">
                          Diagnóstico y checklist:
                        </span>
                        <div className="bg-amber-50 dark:bg-amber-950/30 p-2 sm:p-3 rounded-md text-xs sm:text-sm border border-amber-200 dark:border-amber-800 whitespace-pre-wrap">
                          {sale.technicalDiagnosis}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              {/* Trabajos a realizar + aviso cobro extra */}
              {workScopeSection}

              {/* Kits de Instalación (si tiene) */}
              {/* Kits de Instalación (Detalle Completo Sincronizado - Dark Mode Ready) */}
              {saleKits && saleKits.length > 0 && (
                <section className="space-y-4">
                  <h3 className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100 border-b pb-2 text-sm sm:text-base uppercase tracking-tight border-slate-200 dark:border-slate-800">
                    <Package className="h-4 w-4 text-primary" /> 
                    {sale.serviceType === "technical_visit" ? "Equipos de Servicio" : "Kits y Equipamiento Programado"}
                  </h3>
                  <div className="space-y-4">
                    {saleKits.map((item, index: number) => (
                      <div
                        key={index}
                        className="flex flex-col p-4 rounded-xl border bg-slate-50/50 dark:bg-slate-900/40 shadow-sm transition-all hover:shadow-md border-slate-200 dark:border-slate-800"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="space-y-1">
                            <h4 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                              {item.name || item.kit?.name || "Kit no especificado"}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                              {item.kit?.code ? `Código: ${item.kit.code} • ` : ""}Precio unitario: {formatCurrency(item.unitPrice)}
                            </p>
                          </div>
                          <Badge variant="default" className="bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 font-bold px-3 py-1 text-sm rounded-full border-none">
                            x{item.quantity}
                          </Badge>
                        </div>

                        {/* Ficha Técnica UI Sincronizada - Dark Mode */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200/60 dark:border-slate-800/60">
                          <div className="space-y-2">
                            {(item.description || item.kit?.description) && (
                              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
                                "{item.description || item.kit.description}"
                              </p>
                            )}
                            {(item.features || item.kit?.features) && Array.isArray(item.features || item.kit.features) && (
                              <div className="space-y-1">
                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Características:</p>
                                <ul className="grid grid-cols-1 gap-1">
                                  {(item.features || item.kit.features).slice(0, 6).map((f, fi: number) => (
                                    <li key={fi} className="text-xs text-slate-900 dark:text-slate-200 flex items-center gap-2 font-medium">
                                      <div className="h-1 w-1 rounded-full bg-primary" /> {typeof f === 'string' ? f : f.text}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                          <div className="space-y-3 bg-white/60 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200/40 dark:border-slate-700/40">
                            {(item.warranty || item.kit?.warranty) && (
                              <div>
                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Garantía Somme:</p>
                                <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-sm">
                                  <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                  {item.warranty || item.kit.warranty} {item.warranty ? "" : "Año"}
                                </div>
                              </div>
                            )}
                            {(item.components || item.kit?.components) && Array.isArray(item.components || item.kit.features) && (
                              <div>
                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Equipamiento Incluido:</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(item.components || item.kit.components).map((c, ci: number) => (
                                    <span key={ci} className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md font-semibold border border-slate-200 dark:border-slate-700">
                                      {typeof c === 'string' ? c : c.name}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Información de inicio de instalación - Solo para instalaciones en progreso */}
              {isInstallationInProgress(sale.installationStatus) && (
                <section className="space-y-3 sm:space-y-4">
                  <h3 className="flex items-center gap-2 font-semibold text-orange-600 border-b pb-2 text-sm sm:text-base">
                    <Wrench className="h-4 w-4" />
                    {sale.serviceType === "technical_visit"
                      ? "Estado del Servicio Técnico"
                      : "Estado de Instalación"}
                  </h3>
                  <div className="bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                      {/* Usuario que inició */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full">
                          <User className="h-4 w-4 text-orange-600" />
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-xs">
                            Iniciado por:
                          </span>
                          <span className="font-semibold text-orange-800">
                            {sale.startedBy
                              ? `${sale.startedBy.firstName} ${sale.startedBy.lastName}`
                              : "Usuario no disponible"}
                          </span>
                        </div>
                      </div>

                      {/* Fecha y hora de inicio */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full">
                          <Clock className="h-4 w-4 text-orange-600" />
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-xs">
                            Fecha y hora de inicio:
                          </span>
                          <span className="font-semibold text-orange-800">
                            {sale.startedAt
                              ? new Date(sale.startedAt).toLocaleString(
                                  "es-ES",
                                  {
                                    year: "numeric",
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    second: "2-digit",
                                  },
                                )
                              : "Fecha no disponible"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Información completa de instalación finalizada */}
              {isInstallationTerminal(sale.installationStatus) && (
                <section className="space-y-3 sm:space-y-4">
                  <h3 className="flex items-center gap-2 font-semibold text-emerald-600 border-b pb-2 text-sm sm:text-base">
                    <CheckCircle className="h-4 w-4" />
                    {sale.serviceType === "technical_visit"
                      ? "Servicio Técnico Completado"
                      : "Instalación Completada"}
                  </h3>
                  <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4 space-y-4">
                    {/* Información de inicio y finalización */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs sm:text-sm">
                      {/* Usuario que inició */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
                          <User className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-xs">
                            Iniciado por:
                          </span>
                          <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                            {sale.startedBy
                              ? `${sale.startedBy.firstName} ${sale.startedBy.lastName}`
                              : "Usuario no disponible"}
                          </span>
                        </div>
                      </div>

                      {/* Fecha y hora de inicio */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
                          <Clock className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-xs">
                            Fecha y hora de inicio:
                          </span>
                          <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                            {sale.startedAt
                              ? new Date(sale.startedAt).toLocaleString(
                                  "es-ES",
                                  {
                                    year: "numeric",
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                )
                              : "Fecha no disponible"}
                          </span>
                        </div>
                      </div>

                      {/* Usuario que finalizó */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
                          <CheckCircle className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-xs">
                            Finalizado por:
                          </span>
                          <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                            {sale.completedBy
                              ? `${sale.completedBy.firstName} ${sale.completedBy.lastName}`
                              : "Usuario no disponible"}
                          </span>
                        </div>
                      </div>

                      {/* Fecha y hora de finalización */}
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
                          <Calendar className="h-4 w-4 text-emerald-600" />
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-xs">
                            Fecha y hora de finalización:
                          </span>
                          <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                            {sale.completedAt
                              ? new Date(sale.completedAt).toLocaleString(
                                  "es-ES",
                                  {
                                    year: "numeric",
                                    month: "2-digit",
                                    day: "2-digit",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                )
                              : "Fecha no disponible"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Productos utilizados */}
                    {(() => {
                      logger.info("Rendering products section - sale.usedProducts", { usedProducts: sale.usedProducts });
                      logger.info("Rendering products section - Array.isArray(sale.usedProducts)", { isArray: Array.isArray(sale.usedProducts) });
                      logger.info("Rendering products section - sale.usedProducts?.length", { length: sale.usedProducts?.length });

                      if (
                        !sale.usedProducts ||
                        !Array.isArray(sale.usedProducts) ||
                        sale.usedProducts.length === 0
                      ) {
                        logger.info(
                          "Not showing products section - conditions not met",
                        );
                        return null;
                      }

                      logger.info("Showing products section", { productCount: sale.usedProducts.length });
                      return (
                        <div className="border-t border-emerald-200 dark:border-emerald-800 pt-4">
                          <h4 className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300 mb-3 text-sm">
                            <Package className="h-4 w-4" />
                            {sale.serviceType === "technical_visit"
                              ? "Productos/Repuestos Utilizados"
                              : "Productos Utilizados"}
                          </h4>
                          <div className="space-y-2">
                            {sale.usedProducts.map(
                              (product: UsedProductView, index: number) => {
                                logger.info("Rendering product", { product });
                                return (
                                  <div
                                    key={index}
                                    className="flex justify-between items-center bg-white/50 dark:bg-gray-800/50 p-2 rounded border border-emerald-100 dark:border-emerald-800"
                                  >
                                    <div className="flex-1">
                                      <span className="font-medium text-sm text-gray-900 dark:text-gray-100">
                                        {product.name ||
                                          `Producto ID: ${product.productId}`}
                                      </span>
                                      {product.code && (
                                        <span className="text-xs text-muted-foreground ml-2">
                                          ({product.code})
                                        </span>
                                      )}
                                    </div>
                                    <span className="font-semibold text-emerald-700 dark:text-emerald-300 text-sm">
                                      {product.quantity} unidad
                                      {product.quantity !== 1 ? "es" : ""}
                                    </span>
                                  </div>
                                );
                              },
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Fotos de visita o garantía */}
                    {(() => {
                      const photoUrls = getInstallationPhotoUrls(sale);
                      if (photoUrls.length === 0) return null;
                      return (
                        <div className="border-t border-emerald-200 dark:border-emerald-800 pt-4">
                          <h4 className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300 mb-3 text-sm">
                            <Camera className="h-4 w-4" />
                            {sale.serviceType === "technical_visit"
                              ? "Fotos de la Visita"
                              : "Foto de Garantía"}
                          </h4>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {photoUrls.map((photoUrl, index) => (
                              <div key={`${photoUrl}-${index}`} className="bg-white/50 dark:bg-gray-800/50 p-3 rounded border border-emerald-100 dark:border-emerald-800">
                                <Image
                                  src={photoUrl}
                                  alt={sale.serviceType === "technical_visit"
                                    ? `Foto ${index + 1} de visita técnica - ${sale.clientName}`
                                    : `Garantía de instalación - ${sale.clientName}`}
                                  width={0}
                                  height={0}
                                  sizes="(max-width: 640px) 100vw, 448px"
                                  className="w-full max-w-md mx-auto rounded-lg shadow-sm"
                                  onClick={() => window.open(photoUrl, "_blank")}
                                  style={{ cursor: "pointer", width: "100%", height: "auto" }}
                                />
                                <p className="text-center text-xs text-muted-foreground mt-2">
                                  Haz clic para ver en tamaño completo
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Notas de finalización */}
                    {sale.completionNotes && (
                      <div className="border-t border-emerald-200 dark:border-emerald-800 pt-4">
                        <h4 className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300 mb-2 text-sm">
                          <MessageSquare className="h-4 w-4" />
                          {sale.serviceType === "technical_visit"
                            ? "Notas del Servicio"
                            : "Notas de Finalización"}
                        </h4>
                        <div className="bg-white/50 dark:bg-gray-800/50 p-3 rounded border border-emerald-100 dark:border-emerald-800 text-sm text-gray-900 dark:text-gray-100">
                          {sale.completionNotes}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Notas Adicionales */}
              {sale.notes && (
                <section>
                  <h4 className="flex items-center gap-2 font-medium text-xs sm:text-sm text-muted-foreground mb-2">
                    <MessageSquare className="h-3 w-3 sm:h-3.5 sm:w-3.5" />{" "}
                    Notas Adicionales
                  </h4>
                  <div className="text-xs sm:text-sm bg-yellow-50 dark:bg-yellow-950/30 text-yellow-900 dark:text-yellow-100 p-2 sm:p-3 rounded-md border border-yellow-100 dark:border-yellow-800">
                    {sale.notes}
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* Vista de impresión - Copiada del formato de Cotizaciones */}
        {/* Vista de impresión - Copiada del formato de Cotizaciones */}
        <InstallationPrint ref={printRef} sale={sale} />
      </ModalLayout>

      <CompleteInstallationDialog
        open={showCompleteDialog}
        onOpenChange={setShowCompleteDialog}
        installation={sale}
        onComplete={handleCompleteInstallation}
        isLoading={isUpdating}
      />
    </>
  );
}

