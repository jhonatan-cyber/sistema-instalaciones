"use client";

import { Button } from "@/components/ui/button";
import { CalendarClock, Loader2 } from "lucide-react";

export function ScheduleFormActions({
  isSubmitting,
  isRescheduling,
  isTechnicalVisit,
  onCancel,
}: {
  isSubmitting: boolean;
  isRescheduling: boolean;
  isTechnicalVisit: boolean;
  onCancel?: () => void;
}) {
  return (
<div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
  <Button
    type="button"
    variant="outline"
    onClick={onCancel}
    className="rounded-full order-2 sm:order-1"
  >
    Cancelar
  </Button>
  <Button
    type="submit"
    disabled={isSubmitting}
    className="rounded-full order-1 sm:order-2 flex-1 sm:flex-none"
  >
    {isSubmitting ? (
      <>
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
        {isRescheduling
          ? "Reprogramando..."
          : "Programando..."}
      </>
    ) : (
      <>
        <CalendarClock className="h-4 w-4 mr-2" />
        {isRescheduling
          ? `Reprogramar ${isTechnicalVisit ? "Servicio Técnico" : "Instalación"}`
          : `Programar ${isTechnicalVisit ? "Servicio Técnico" : "Instalación"}`}
      </>
    )}
  </Button>
</div>
  );
}
