"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Sale, Vehicle } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { logger } from "@/lib/server/logger";
import { toast } from "sonner";
import { useInstallationKits } from "@/hooks/use-installation-kits";
import { openPrintWindow } from "./installation-print";
import {
  installationSchema,
  buildScheduledAt,
  type ExistingInstallation,
  type ExistingInstallationKit,
  type InstallationFormData,
} from "./schedule-installation-schema";

export function buildInstallationDefaults(
  existingData: ExistingInstallation | undefined,
  defaultDate: Date | null | undefined,
): InstallationFormData {
  const scheduled = existingData?.installationScheduledAt
    ? new Date(existingData.installationScheduledAt)
    : defaultDate
      ? new Date(defaultDate)
      : (() => {
          const now = new Date();
          const currentHour = now.getHours();
          if (currentHour >= 18) {
            const tomorrow = new Date(now);
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);
            return tomorrow;
          }
          now.setHours(0, 0, 0, 0);
          return now;
        })();
  const dateOnly = new Date(scheduled.getFullYear(), scheduled.getMonth(), scheduled.getDate());
  const timeStart = existingData?.installationScheduledAt
    ? new Date(existingData.installationScheduledAt).toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
  const timeEnd = existingData?.installationScheduledAt
    ? (() => {
        const date = new Date(existingData.installationScheduledAt);
        date.setMinutes(date.getMinutes() + 30);
        return date.toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
        });
      })()
    : "";
  const defaults = {
    serviceType:
      (existingData?.serviceType as "installation" | "technical_visit") || "installation",
    shift: (existingData?.shift as "morning" | "afternoon") || "morning",
    date: dateOnly,
      vehicleId: existingData?.vehicleId || "none",
      commission: existingData?.installerCommission || 0,
      details: existingData?.installationDetails || "",
      manualClientName: existingData?.clientName || "",
      manualClientPhone: existingData?.clientPhone || "",
      manualClientCi: existingData?.clientCi || "",
      manualClientAddress: existingData?.clientAddress || "",
      manualInstallationCost: existingData?.installationCost || 0,
      technicalDescription: existingData?.technicalDescription || "",
      technicalDiagnosis: existingData?.technicalDiagnosis || "",
      workToDo: existingData?.workToDo || "",
      extraChargesApplicable: true,
      extraChargesNote: "Se cobrará extra por trabajos que no estén en el presupuesto realizado.",
      kits:
        existingData?.kits?.map((item) => {
          const k = item as ExistingInstallationKit;
          return {
            kitId: k.kitId,
            name: k.name || k.kit?.name || "Kit de instalación",
            quantity: k.quantity,
            unitPrice: k.unitPrice,
            components: k.components || k.kit?.components || [],
          };
        }) || [],
    timeStart,
    timeEnd,
  };
  // Mismo contrato que el defaultValues inline original (que llegaba a useForm).
  return defaults as unknown as InstallationFormData;
}

export interface ScheduleInstallationFormOptions {
  saleId?: string;
  existingData?: ExistingInstallation;
  isRescheduling?: boolean;
  onSuccess?: () => void;
}

export function useScheduleInstallationForm({
  saleId,
  defaultDate,
  existingData,
  isRescheduling = false,
  onSuccess,
}: ScheduleInstallationFormOptions & { defaultDate?: Date | null }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const isListMode = !saleId;

  const { data: kitsData, isLoading: isLoadingKits } = useInstallationKits({
    status: "active",
  });

  const form = useForm<InstallationFormData>({
    resolver: zodResolver(installationSchema),
    defaultValues: buildInstallationDefaults(existingData, defaultDate),
  });

  useEffect(() => {
    fetchVehicles();
  }, []);

  const watchedKits = form.watch("kits");
useEffect(() => {
  if (watchedKits && watchedKits.length > 0) {
    const totalKits = watchedKits.reduce(
      (sum, kit) => sum + kit.unitPrice * kit.quantity,
      0,
    );
    form.setValue("manualInstallationCost", totalKits, { shouldDirty: true });
  }
}, [watchedKits, form]);

async function fetchVehicles() {
  try {
    const data = await apiFetchJson<Vehicle[]>("/api/vehicles");
    const vehiclesArray = Array.isArray(data) ? data : [];
    const activeVehicles = vehiclesArray.filter(
      (vehicle) => vehicle.activo,
    );
    setVehicles(activeVehicles);
  } catch (error) {
    logger.error("Error fetching vehicles:", error);
    setVehicles([]);
  }
}

async function onSubmit(values: InstallationFormData) {
  const scheduledAt = buildScheduledAt(
    values.date,
    values.timeStart || "08:00",
  );
  const targetSaleId = saleId;

  const isManualInstallation = isListMode && !targetSaleId;

  if (isManualInstallation && !values.manualClientName?.trim()) {
    toast.error("Por favor ingresa el nombre del cliente");
    return;
  }

  if (isManualInstallation) {
    if (!values.manualClientPhone?.trim()) {
      toast.error("El teléfono es requerido para instalaciones manuales");
      return;
    }
    if (!values.manualClientCi?.trim()) {
      toast.error("El CI es requerido para instalaciones manuales");
      return;
    }
    if (!values.manualClientAddress?.trim()) {
      toast.error("La dirección es requerida para instalaciones manuales");
      return;
    }
  }

  setIsSubmitting(true);
  try {
    let clientName = "Cliente Manual";
    let clientAddress = null;
    let clientCi = null;
    let clientId = null;

    if (targetSaleId) {
      const sale = await apiFetchJson<Sale>(`/api/sales/${targetSaleId}`);
      clientName = sale.client
        ? `${sale.client.firstName} ${sale.client.lastName}`
        : sale.clientName || "Cliente sin nombre";

      clientAddress = sale.client?.address || sale.clientAddress || null;
      clientId = sale.clientId || null;
      clientCi = sale.client?.ci || sale.clientCi || null;
    } else {
      clientName = values.manualClientName || "Cliente Manual";
      clientAddress = values.manualClientAddress || null;
      clientCi = values.manualClientCi || null;
    }

    let installerIds: string[] = [];
    if (values.vehicleId && values.vehicleId !== "none") {
      const selectedVehicle = vehicles.find((v) => v.id === values.vehicleId);
      if (selectedVehicle && selectedVehicle.operators) {
        installerIds = selectedVehicle.operators.map((op) => op.id);
      }
    }

    const result = await apiFetchJson<{ id: string }>(`/api/installations`, {
      method: "POST",
      body: JSON.stringify({
        id: existingData?.id || null,
        serviceType: values.serviceType,
        shift: values.shift,
        saleId: targetSaleId || null,
        scheduledAt,
        timeStart: values.timeStart || "08:00",
        timeEnd: values.timeEnd || "18:00",
        vehicleId: values.vehicleId === "none" ? null : values.vehicleId,
        installerIds: installerIds.length > 0 ? installerIds : null,
        installerCommission: values.commission || 0,
        installationDetails: values.details || null,
        clientName,
        clientAddress,
        clientId,
        clientPhone: values.manualClientPhone || null,
        clientCi: clientCi || null,
        installationCost: values.manualInstallationCost || 0,
        technicalDescription: values.technicalDescription || null,
        technicalDiagnosis: values.technicalDiagnosis || null,
        workToDo: values.workToDo || null,
        extraChargesApplicable: true,
        extraChargesNote: "Se cobrará extra por trabajos que no estén en el presupuesto realizado.",
        kits:
          values.kits?.map((k) => ({
            kitId: k.kitId,
            name: k.name,
            description: k.description || null,
            components: k.components || null,
            features: k.features || null,
            warranty: k.warranty || null,
            quantity: k.quantity,
            unitPrice: k.unitPrice,
          })) || [],
      }),
    });

    toast.success(
      values.serviceType === "technical_visit"
        ? "Servicio técnico programado correctamente"
        : "Instalación programada correctamente",
    );

    window.dispatchEvent(
      new CustomEvent(
        isRescheduling ? "installation-updated" : "installation-created",
        {
          detail: {
            installationId: result.id,
            serviceType: values.serviceType,
            isRescheduling,
          },
        },
      ),
    );

    triggerPrint();

    onSuccess?.();
    form.reset();
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : values.serviceType === "technical_visit"
          ? "Error al programar servicio técnico"
          : "Error al programar instalación",
    );
  } finally {
    setIsSubmitting(false);
  }
}

  const isTechnicalVisit = form.watch("serviceType") === "technical_visit";

const printSale = {
  id: existingData?.id || "NUEVO",
  serviceType: form.watch("serviceType"),
  shift: form.watch("shift"),
  timeStart: form.watch("timeStart"),
  timeEnd: form.watch("timeEnd"),
  installationScheduledAt: form.watch("date")
    ? new Date(form.watch("date")).toISOString()
    : null,
  clientName:
    form.watch("manualClientName") ||
    existingData?.clientName ||
    null,
  clientAddress:
    form.watch("manualClientAddress") ||
    existingData?.clientAddress ||
    null,
  clientPhone:
    form.watch("manualClientPhone") ||
    existingData?.clientPhone ||
    null,
  kits:
    (form.watch("kits") || []).map((k) => ({
      quantity: k.quantity,
      unitPrice: k.unitPrice,
      kit: {
        name: k.name,
        description: k.description,
        features: k.features,
        components: k.components as Array<string | { name: string; quantity?: number }> | undefined,
        warranty: k.warranty,
      },
    })) || [],
  installationCost: form.watch("manualInstallationCost") || 0,
  workToDo: form.watch("workToDo") || null,
  installationDetails: form.watch("details") || null,
  technicalDescription:
    form.watch("technicalDescription") || null,
  extraChargesApplicable: true,
  extraChargesNote:
    "Se cobrará extra por trabajos que no estén en el presupuesto realizado.",
};

  const triggerPrint = () => {
    if (printRef.current) openPrintWindow(printRef.current);
  };

  return {
    form,
    vehicles,
    isSubmitting,
    printRef,
    printSale,
    isListMode,
    isTechnicalVisit,
    kits: kitsData?.kits ?? [],
    isLoadingKits,
    onSubmit,
  };
}
