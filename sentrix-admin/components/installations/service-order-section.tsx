"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Wrench } from "lucide-react";
import type { InstallationFormHandle } from "./schedule-installation-form-types";

export function ServiceOrderSection({
  form,
  isTechnicalVisit,
}: {
  form: InstallationFormHandle;
  isTechnicalVisit: boolean;
}) {
  return (
<div className="space-y-3 sm:space-y-4">
  <div className="flex items-center gap-2 pb-2 border-b">
    <FileText className="h-4 w-4 text-muted-foreground" />
    <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
      Orden de Servicio / Contrato
    </h3>
  </div>

  {isTechnicalVisit && (
    <FormField
      control={form.control}
      name="technicalDescription"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Motivo del Servicio Técnico</FormLabel>
          <FormControl>
            <div className="relative">
              <Wrench className="absolute left-3 top-3 text-muted-foreground h-4 w-4" />
              <Textarea
                placeholder="Describe el problema, mantenimiento o motivo del servicio técnico..."
                className="pl-10 rounded-full resize-none"
                rows={3}
                {...field}
              />
            </div>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )}

  <FormField
    control={form.control}
    name="workToDo"
    render={({ field }) => (
      <FormItem>
        <FormLabel>
          {isTechnicalVisit
            ? "Trabajos a realizar (alcance del servicio)"
            : "Trabajos a realizar (alcance de la instalación)"}
        </FormLabel>
        <FormControl>
          <Textarea
            placeholder={
              isTechnicalVisit
                ? "Ej: Revisión del sistema, prueba de cámaras, actualización de firmware..."
                : "Ej: Instalación de cámara 4K, cableado por canaleta, configuración de app..."
            }
            className="rounded-full resize-none"
            rows={3}
            {...field}
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />

</div>
  );
}
