"use client";

import type { InstallationKit } from "@/lib/types";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { DollarSign, Package } from "lucide-react";
import { InstallationKitPicker } from "./installation-kit-picker";
import { InstallationKitCard } from "./installation-kit-card";
import type { InstallationFormHandle } from "./schedule-installation-form-types";

export function KitsSection({
  form,
  kits,
  isLoadingKits,
}: {
  form: InstallationFormHandle;
  kits: InstallationKit[];
  isLoadingKits: boolean;
}) {
  return (
<div className="space-y-3 sm:space-y-4">
  <div className="flex items-center justify-between pb-2 border-b">
    <div className="flex items-center gap-2">
      <Package className="h-4 w-4 text-muted-foreground" />
      <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
        Kits de Instalación
      </h3>
    </div>
    <span className="text-[10px] sm:text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
      Opcional
    </span>
  </div>

  <div className="space-y-4">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
    {form.watch("serviceType") !== "technical_visit" && (
      <InstallationKitPicker
        form={form}
        kits={kits}
        isLoadingKits={isLoadingKits}
      />
    )}
      <FormField
        control={form.control}
        name="manualInstallationCost"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              {form.watch("serviceType") === "technical_visit"
                ? "Costo del Servicio Técnico"
                : "Precio de Instalación"}
            </FormLabel>
            <FormControl>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  className="pl-10 rounded-full w-full"
                  {...field}
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
    <div className="space-y-2">
      {form.watch("kits")?.map((kit, index: number) => (
      <InstallationKitCard key={`${kit.kitId}-${index}`} form={form} kit={kit} index={index} />
      ))}
    </div>
  </div>
</div>
  );
}
