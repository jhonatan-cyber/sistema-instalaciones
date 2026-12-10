"use client";

import { useState, useEffect, useRef } from "react";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  Wrench,
  MessageSquare,
  ClipboardList,
  AlertTriangle,
} from "lucide-react";
import type { Sale } from "@/lib/types";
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
import {
  InstallationKitsSection,
  type SaleKitItem,
} from "./installation-kits-section";
import { InstallationCompletionSection } from "./installation-completion-section";
import { InstallationScheduledDetailsSection } from "./installation-scheduled-details-section";
import { InstallationPendingDetailsSection } from "./installation-pending-details-section";
import { InstallationProgressSection } from "./installation-progress-section";
import { downloadInstallationPdf } from "./installation-pdf-download";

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

  const handleDownloadPDF = () =>
    downloadInstallationPdf(sale, printRef.current);

  // Debug: Log the sale data when dialog opens
  useEffect(() => {
    if (open && sale) {
      logger.info("InstallationDetailsDialog - sale data", { sale });
      logger.info("InstallationDetailsDialog - usedProducts", {
        usedProducts: sale.usedProducts,
      });
      logger.info("InstallationDetailsDialog - warrantyPhotoUrl", {
        warrantyPhotoUrl: sale.warrantyPhotoUrl,
      });
      logger.info("InstallationDetailsDialog - installationStatus", {
        installationStatus: sale.installationStatus,
      });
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
            Cualquier trabajo o material adicional fuera del presupuesto será
            cotizado y cobrado por separado.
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
              <InstallationPendingDetailsSection sale={sale} />

              <InstallationKitsSection
                items={saleKits ?? []}
                serviceType={sale.serviceType}
              />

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

                  {sale.serviceType === "technical_visit" &&
                    sale.technicalDiagnosis && (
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
              <InstallationScheduledDetailsSection sale={sale} />

              {/* Trabajos a realizar + aviso cobro extra */}
              {workScopeSection}

              <InstallationKitsSection
                items={saleKits ?? []}
                serviceType={sale.serviceType}
              />

              {/* Información de inicio de instalación - Solo para instalaciones en progreso */}
              {isInstallationInProgress(sale.installationStatus) && (
                <InstallationProgressSection sale={sale} />
              )}

              <InstallationCompletionSection sale={sale} />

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
