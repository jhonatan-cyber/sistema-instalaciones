"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AlertTriangle, CalendarClock } from "lucide-react";
import type { Client, InstallationRow, Sale, User, Vehicle } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import { formatDate as formatGlobalDate } from "@/lib/format-utils";
import { formatCurrency } from "@/lib/format-utils";
import { useAuth } from "@/lib/auth-context";
import { InstallationDetailsDialog } from "@/components/installations/installation-details-dialog";
import { GridCalendar } from "@/components/installations/grid-calendar";
import { DayInstallationsView } from "@/components/installations/day-installations-view";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";
import { useOptimizedEffects } from "@/hooks/use-optimized-effects";
import { logger } from "@/lib/server/logger";
export default function InstallationsPage() {
  const router = useRouter();
  const { canView, canCreate } = usePermissions();
  const { user } = useAuth();
  const { safeCallback, debounce, safeTimeout } = useOptimizedEffects();
  
  const [sales, setSales] = useState<Sale[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDayView, setShowDayView] = useState(false);
  const [installationToCancel, setInstallationToCancel] = useState<Sale | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [installationToDelete, setInstallationToDelete] = useState<Sale | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadInstallations = useCallback(async () => {
    try {
      setIsLoading(true);

      const isAdmin =
        user?.role?.toLowerCase() === "admin" ||
        user?.role?.toLowerCase() === "administrador";

      let installationsUrl = "/api/installations";
      if (!isAdmin && user?.id) {
        installationsUrl = `/api/installations?installerId=${user.id}`;
      }

      const installations = await apiFetchJson<InstallationRow[]>(installationsUrl);

      const salesFromInstallations = installations.map((installation): Sale => ({
        id: installation.saleId || installation.id,
        installationId: installation.id,
        date: installation.sale?.date ?? installation.scheduledAt ?? new Date(),
        clientId: installation.clientId || null,
        client: installation.client,
        clientName: installation.clientName,
        clientPhone: installation.clientPhone,
        clientAddress: installation.clientAddress,
        installers: installation.installers || [],
        installerName:
          installation.installers && installation.installers.length > 0
            ? installation.installers
                .map(
                  (installer: User) =>
                    `${installer.firstName} ${installer.lastName}`,
                )
                .join(", ")
            : undefined,
        installerCommission: installation.installerCommission || 0,
        vehicleId: installation.vehicleId,
        vehicle: installation.vehicle,
        timeStart: installation.timeStart ?? undefined,
        timeEnd: installation.timeEnd ?? undefined,
        installationCost: installation.installationCost || 0,
        installationStatus: installation.status,
        installationScheduledAt: installation.scheduledAt,
        installationDetails: installation.installationDetails ?? undefined,
        startedAt: installation.startedAt ?? undefined,
        startedBy: installation.startedBy ?? undefined,
        completedAt: installation.completedAt ?? undefined,
        completedBy: installation.completedBy ?? undefined,
        completionNotes: installation.notes ?? undefined,
        usedProducts: installation.usedProducts || [],
        warrantyPhotoUrl: installation.warrantyPhotoUrl ?? undefined,

        serviceType: installation.serviceType || "installation",
        shift: installation.shift ?? undefined,
        technicalDescription: installation.technicalDescription ?? undefined,
        technicalDiagnosis: installation.technicalDiagnosis ?? undefined,
        kits: installation.kits || [],

        total: installation.sale?.total ?? 0,
        subtotal: installation.sale?.subtotal ?? 0,
        tax: installation.sale?.tax ?? 0,
        discount: installation.sale?.discount ?? 0,
        sellerUserId: installation.sale?.sellerUserId ?? installation.createdBy ?? "",
        createdAt: installation.createdAt
          ? new Date(installation.createdAt)
          : new Date(),
        paymentMethod: installation.sale?.paymentMethod ?? "N/A",
        status: installation.sale?.status ?? "instalacion_manual",
        items: installation.sale?.items ?? [],

        isInstallationOnly: !installation.saleId,
      }));

      safeCallback(() => {
        setSales(salesFromInstallations);
      });
    } catch (error) {
      logger.error("Error loading installations:", error);
      const errorMessage = error instanceof Error ? error.message : "Error desconocido";
      const isSessionExpired =
        errorMessage.includes("SESSION_EXPIRED") ||
        errorMessage.includes("Sesin expirada") ||
        errorMessage.includes("sesin expirada") ||
        errorMessage.includes("invlida");

      if (isSessionExpired) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("session-expired"));
        }
        return;
      }

      toast.error("No se pudieron cargar las instalaciones");
    } finally {
      safeCallback(() => {
        setIsLoading(false);
      });
    }
  }, [user, safeCallback]);

  useEffect(() => {
    loadInstallations();
  }, [loadInstallations]);

  // Función para registrar comisión al finalizar instalación
  const registerCommission = useCallback(async (sale: Sale) => {
    try {
      // Validar que tengamos los datos necesarios
      if (!sale.installerId) {
        toast.error("Error: La instalación no tiene un instalador asignado");
        return;
      }

      if (!sale.installerCommission || sale.installerCommission <= 0) {
        toast.error("Error: La comisión no es válida");
        return;
      }

      // Estructura completa con información esencial del instalador y la instalación
      const commissionData = {
        userId: sale.installerId, // ID del instalador
        saleId: sale.id, // ID de la venta
        amount: Number(sale.installerCommission), // Monto de la comisión
        percentage: 0, // Porcentaje (0 si es monto fijo)
        type: "installation", // Tipo de comisión
        date: new Date(), // Fecha de registro
        status: "pendiente", // Estado pendiente de pago

        // Información esencial del instalador
        installerId: sale.installerId, // ID del instalador
        installerName:
          sale.installerName ||
          (sale.installer
            ? `${sale.installer.firstName} ${sale.installer.lastName}`
            : "N/A"),
        installerCommission: Number(sale.installerCommission),

        // Información esencial de la instalación
        installationDate: sale.installationCompletedAt || new Date(), // Fecha y hora de instalación
        clientName:
          sale.clientName ||
          (sale.client
            ? `${sale.client.firstName} ${sale.client.lastName}`
            : "N/A"),

        // Descripción con detalles importantes
        description: `Comisión por instalación - Instalador: ${sale.installerName || (sale.installer ? `${sale.installer.firstName} ${sale.installer.lastName}` : "N/A")} - Cliente: ${sale.clientName || (sale.client ? `${sale.client.firstName} ${sale.client.lastName}` : "N/A")} - Comisión: ${formatCurrency(sale.installerCommission)}`,
      };

      try {
        const commissionResponse = await apiFetchJson<{ success?: boolean; commission?: { id?: string }; message?: string }>("/api/commissions", {
          method: "POST",
          body: JSON.stringify(commissionData),
        });

        if (commissionResponse.success || commissionResponse.commission?.id) {
          toast.success(
            `Comisión de ${formatCurrency(sale.installerCommission)} registrada para ${commissionData.installerName}`,
          );

          // Disparar evento de actualización de comisiones
          window.dispatchEvent(
            new CustomEvent("commission-created", {
              detail: { commission: commissionResponse, sale },
            }),
          );
        } else {
          toast.error(
            `Error al registrar comisión: ${commissionResponse.message || "Error desconocido"}`,
          );
        }
      } catch (apiError) {
        // Si el endpoint no existe (404, 405), mostrar mensaje informativo
        if (
          (apiError as Error).message &&
          ((apiError as Error).message.includes("404") || (apiError as Error).message.includes("405"))
        ) {
          toast.info(
            `Instalación finalizada. Nota: El registro de comisiones (${formatCurrency(sale.installerCommission)}) estará disponible próximamente.`,
          );
        } else {
          throw apiError; // Re-lanzar otros errores
        }
      }
    } catch (error) {
      toast.error(
        `Error al registrar comisión: ${error instanceof Error ? error.message : "Error desconocido"}`,
      );
    }
  }, []);

  const handleUpdateStatus = useCallback(async (
    saleId: string,
    status: string,
    saleData?: {
      items: { productId: string; quantity: number; price: number }[];
      discount: number;
      iva: number;
      paymentMethod: string;
      installationDetails: string;
    },
  ) => {
    const installation = sales.find(
      (s) => s.id === saleId || s.installationId === saleId,
    );
    if (!installation) {
      toast.error("Instalacin no encontrada");
      return;
    }

    try {
      const installationId = installation.installationId || installation.id;
      const requestBody = JSON.stringify({
        status,
        ...(status === "completada" && {
          completedAt: new Date().toISOString(),
          notes: saleData?.installationDetails || installation.installationDetails,
        }),
      });

      await apiFetchJson(`/api/installations/${installationId}`, {
        method: "PATCH",
        body: requestBody,
      });

      if (!installation.isInstallationOnly && installation.id !== installation.installationId) {
        await apiFetchJson(`/api/sales/${installation.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            installationStatus: status,
            ...(status === "completada" && {
              installationCompletedAt: new Date().toISOString(),
              installationDetails:
                saleData?.installationDetails || installation.installationDetails,
            }),
          }),
        });
      }

      if (
        status === "completada" &&
        installation.installerCommission &&
        installation.installerCommission > 0
      ) {
        await registerCommission(installation);
      }

      toast.success(
        status === "completada"
          ? "Instalacin finalizada correctamente"
          : "Estado actualizado correctamente",
      );

      safeTimeout(() => {
        setRefreshKey((prev) => prev + 1);
        setDetailsOpen(false);
      }, 100);

      window.dispatchEvent(
        new CustomEvent("installation-updated", {
          detail: { installationId, status },
        }),
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Error desconocido";
      const isSessionExpired =
        errorMessage.includes("SESSION_EXPIRED") ||
        errorMessage.includes("Sesin expirada") ||
        errorMessage.includes("sesin expirada") ||
        errorMessage.includes("invlida");

      if (isSessionExpired) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("session-expired"));
        }
        return;
      }

      toast.error(`Error al actualizar estado: ${errorMessage}`);
      throw error;
    }
  }, [sales, safeTimeout, registerCommission]);

  const getInstallationsForDate = useCallback((date: Date) => {
    const target = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    return sales.filter((sale) => {
      const sourceDate = sale.installationScheduledAt || sale.date;
      if (!sourceDate) return false;
      const d = new Date(sourceDate as string | Date);
      const normalized = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      return normalized === target;
    });
  }, [sales]);

  const handleDateSelect = useCallback((date: Date) => {
    setSelectedDate(date);
    setShowDayView(true);
  }, []);

  const handleBackToCalendar = useCallback(() => {
    setShowDayView(false);
    setSelectedDate(null);
  }, []);

  const handleViewDetails = useCallback((sale: Sale) => {
    setSelectedSale(sale);
    setDetailsOpen(true);
  }, []);

  const handleSchedule = useCallback((saleId?: string) => {
    if (saleId) {
      const sale = sales.find((s) => s.id === saleId || s.installationId === saleId);
      if (sale) {
        const installationId = sale.installationId || sale.id;
        router.push(`/installations/${installationId}/edit`);
      }
    } else {
      router.push("/installations/new");
    }
  }, [sales, router]);

  const handleCancelInstallation = useCallback(() => {
    if (installationToCancel) {
      setIsCancelling(true);
      const installationId = installationToCancel.installationId || installationToCancel.id;
      handleUpdateStatus(installationId, "cancelada")
        .then(() => {
          setInstallationToCancel(null);
          setDetailsOpen(false);
        })
        .finally(() => {
          setIsCancelling(false);
        });
    }
  }, [installationToCancel, handleUpdateStatus]);

  const handleDeleteInstallation = useCallback((saleId: string) => {
    const sale = sales.find(s => s.id === saleId || s.installationId === saleId);
    if (sale) {
      setInstallationToDelete(sale);
    }
  }, [sales]);

  const handleDeleteConfirm = useCallback(async () => {
    if (!installationToDelete) return;

    const target = installationToDelete;
    const id = target.installationId || target.id;

    setIsDeleting(true);
    // ⚡ Optimistic UI: Remove immediately from state in real time without waiting or reloading
    setSales((prevSales) =>
      prevSales.filter(
        (s) =>
          s.id !== id &&
          s.installationId !== id &&
          s.id !== target.id &&
          s.installationId !== target.installationId,
      ),
    );

    if (
      selectedSale &&
      (selectedSale.id === id ||
        selectedSale.installationId === id ||
        selectedSale.id === target.id)
    ) {
      setSelectedSale(null);
      setDetailsOpen(false);
    }

    try {
      await apiFetchJson(`/api/installations/${id}`, {
        method: "DELETE",
      });
      toast.success("Instalación eliminada correctamente");
      setInstallationToDelete(null);
      
      // Notificar a otros componentes
      window.dispatchEvent(new CustomEvent("installation-deleted", { 
        detail: { installationId: id } 
      }));
    } catch (error) {
      logger.error("Error deleting installation:", error);
      toast.error("Error al eliminar la instalación");
      // Rollback en caso de error
      loadInstallations();
    } finally {
      setIsDeleting(false);
    }
  }, [installationToDelete, selectedSale, loadInstallations]);

  // Verificar permisos
  if (!canView("installations")) {
    return <NoPermission />;
  }

  // Memoizar la descripción del header
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const headerDescription = useMemo(() => {
    if (showDayView && selectedDate) {
      return `Gestiona las ${getInstallationsForDate(selectedDate).length} instalación(es) programadas para este día`;
    }
    
    const isAdmin =
      user?.role?.toLowerCase() === "admin" ||
      user?.role?.toLowerCase() === "administrador";
    return isAdmin
      ? "Gestiona todas las instalaciones programadas y su estado"
      : "Gestiona tus instalaciones asignadas y su estado";
  }, [showDayView, selectedDate, getInstallationsForDate, user]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          showDayView && selectedDate
            ? `Instalaciones del Día - ${formatGlobalDate(selectedDate)}`
            : "Instalaciones"
        }
        description={headerDescription}
      >
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          {showDayView && selectedDate ? (
            <>
              <Button
                variant="outline"
                onClick={handleBackToCalendar}
                className="rounded-full w-full sm:w-auto"
              >
                <CalendarClock className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Volver al Calendario</span>
                <span className="sm:hidden">Volver</span>
              </Button>
            </>
          ) : (
            <>
              {canCreate("installations") && (
                <Button
                  onClick={() => handleSchedule()}
                  className="rounded-full w-full sm:w-auto"
                >
                  <CalendarClock className="h-4 w-4 mr-2" />
                  <span className="hidden sm:inline">
                    Programar Instalación
                  </span>
                  <span className="sm:hidden">Programar</span>
                </Button>
              )}
            </>
          )}
        </div>
      </PageHeader>

      {/* Vista Principal */}
      {showDayView && selectedDate ? (
        <DayInstallationsView
          date={selectedDate}
          installations={getInstallationsForDate(selectedDate)}
          onBack={handleBackToCalendar}
          onViewDetails={handleViewDetails}
          onSchedule={handleSchedule}
          onUpdateStatus={handleUpdateStatus}
          onDelete={handleDeleteInstallation}
        />
      ) : (
        <GridCalendar
          sales={sales}
          isLoading={isLoading}
          onViewDetails={handleViewDetails}
          onSchedule={handleSchedule}
          onDateSelect={handleDateSelect}
        />
      )}

      {/* Diálogo de detalles */}
      <InstallationDetailsDialog
        sale={selectedSale}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        onUpdateStatus={handleUpdateStatus}
        onSchedule={handleSchedule}
        onRequestCancel={setInstallationToCancel}
      />

      <ConfirmDialog
        open={!!installationToCancel}
        onOpenChange={(open) => !open && setInstallationToCancel(null)}
        onConfirm={handleCancelInstallation}
        isLoading={isCancelling}
        title="¿Cancelar instalación?"
        description="Confirmación de cancelación"
        icon={<AlertTriangle className="h-5 w-5" />}
        variant="warning"
        confirmLabel={isCancelling ? "Cancelando..." : "Confirmar Cancelación"}
        cancelLabel="Volver"
      >
        <p>
          ¿Estás seguro de que deseas cancelar la instalación para el cliente{" "}
          <span className="font-semibold text-foreground">
            {installationToCancel?.clientName || "No especificado"}
          </span>
          ?
        </p>
        <p className="mt-2 text-muted-foreground">
          Esta acción no se puede deshacer. La instalación quedará marcada como cancelada.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={!!installationToDelete}
        onOpenChange={(open) => !open && setInstallationToDelete(null)}
        onConfirm={handleDeleteConfirm}
        isLoading={isDeleting}
        title="¿Eliminar instalación?"
        description="Esta acción eliminará permanentemente la programación"
        icon={<AlertTriangle className="h-5 w-5" />}
        variant="danger"
        confirmLabel={isDeleting ? "Eliminando..." : "Eliminar Permanentemente"}
        cancelLabel="Cancelar"
      >
        <p>
          ¿Estás seguro de que deseas eliminar la instalación para el cliente{" "}
          <span className="font-semibold text-foreground">
            {installationToDelete?.clientName || "No especificado"}
          </span>
          ?
        </p>
        <p className="mt-2 text-muted-foreground">
          Esta acción eliminará la programación de la instalación. Si la instalación tiene una venta asociada, la venta NO se eliminará, pero perderá su estado de programación.
        </p>
      </ConfirmDialog>
    </div>
  );
}

