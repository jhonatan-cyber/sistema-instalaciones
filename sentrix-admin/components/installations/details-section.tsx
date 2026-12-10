"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { FileText } from "lucide-react";
import type { InstallationFormHandle } from "./schedule-installation-form-types";

export function DetailsSection({ form }: { form: InstallationFormHandle }) {
  return (
<div className="space-y-3 sm:space-y-4">
  <div className="flex items-center gap-2 pb-2 border-b">
    <FileText className="h-4 w-4 text-muted-foreground" />
    <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
      Detalles Adicionales
    </h3>
  </div>

  <FormField
    control={form.control}
    name="details"
    render={({ field }) => (
      <FormItem>
        <FormControl>
          <Textarea
            placeholder="Observaciones o requerimientos especiales para la instalación..."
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
