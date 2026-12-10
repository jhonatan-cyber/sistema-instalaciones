"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { ArrowLeft, CalendarClock } from "lucide-react";
import { InstallationPrint } from "./installation-print";
import { useScheduleInstallationForm } from "./use-schedule-installation-form";
import { ServiceTypeSection } from "./service-type-section";
import { ManualClientSection } from "./manual-client-section";
import { ScheduleSection } from "./schedule-section";
import { VehicleSection } from "./vehicle-section";
import { KitsSection } from "./kits-section";
import { ServiceOrderSection } from "./service-order-section";
import { DetailsSection } from "./details-section";
import { ScheduleFormActions } from "./schedule-form-actions";
import type { ScheduleInstallationFormProps } from "./schedule-installation-schema";

export function ScheduleInstallationForm({
  saleId,
  defaultDate,
  existingData,
  isRescheduling = false,
  onSuccess,
  onCancel,
}: ScheduleInstallationFormProps) {
  const {
    form,
    vehicles,
    isSubmitting,
    printRef,
    printSale,
    isListMode,
    isTechnicalVisit,
    kits,
    isLoadingKits,
    onSubmit,
  } = useScheduleInstallationForm({
    saleId,
    defaultDate,
    existingData,
    isRescheduling,
    onSuccess,
  });

  return (
<div className="space-y-6">
  <div className="flex items-center justify-between gap-4">
    <div>
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <CalendarClock className="h-6 w-6" />
        {isRescheduling
          ? `Reprogramar ${isTechnicalVisit ? "Servicio Técnico" : "Instalación"}`
          : `Programar ${isTechnicalVisit ? "Servicio Técnico" : "Instalación"}`}
      </h1>
      <p className="text-muted-foreground text-sm">
        {isRescheduling
          ? "Modifica la fecha y hora del servicio."
          : isTechnicalVisit
            ? "Define fecha, hora y asigna un técnico para el servicio."
            : "Define fecha, hora y asigna un instalador."}
      </p>
    </div>
    <Button
      variant="ghost"
      size="icon"
      aria-label="Volver"
      onClick={onCancel}
      className="h-10 w-10 shrink-0"
      title="Volver"
    >
      <ArrowLeft className="h-5 w-5" />
    </Button>
  </div>

      <Card>
        <CardContent className="pt-6">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-5 sm:space-y-6"
            >
              <ServiceTypeSection form={form} />

              {isListMode && <ManualClientSection form={form} />}

              <ScheduleSection form={form} isRescheduling={isRescheduling} />

              <VehicleSection form={form} vehicles={vehicles} />

              <KitsSection
                form={form}
                kits={kits}
                isLoadingKits={isLoadingKits}
              />

              <ServiceOrderSection
                form={form}
                isTechnicalVisit={isTechnicalVisit}
              />

              <DetailsSection form={form} />

              <ScheduleFormActions
                isSubmitting={isSubmitting}
                isRescheduling={isRescheduling}
                isTechnicalVisit={isTechnicalVisit}
                onCancel={onCancel}
              />
            </form>
          </Form>
        </CardContent>
      </Card>

      <InstallationPrint ref={printRef} sale={printSale} />
    </div>
  );
}
