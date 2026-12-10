"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Settings, Sun, Moon, Wrench } from "lucide-react";
import type { InstallationFormHandle } from "./schedule-installation-form-types";

export function ServiceTypeSection({ form }: { form: InstallationFormHandle }) {
  return (
<div className="space-y-3 sm:space-y-4">
  <div className="flex items-center gap-2 pb-2 border-b">
    <Settings className="h-4 w-4 text-muted-foreground" />
    <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
      Tipo de Servicio
    </h3>
  </div>

  <FormField
    control={form.control}
    name="serviceType"
    render={({ field }) => (
      <FormItem>
        <FormLabel>
          Servicio <span className="text-red-500">*</span>
        </FormLabel>
        <Select value={field.value} onValueChange={field.onChange}>
          <FormControl>
            <SelectTrigger className="rounded-full w-full">
              <SelectValue placeholder="Selecciona el tipo de servicio" />
            </SelectTrigger>
          </FormControl>
          <SelectContent>
            <SelectItem value="installation">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-blue-600" />
                <span>Instalación</span>
              </div>
            </SelectItem>
            <SelectItem value="technical_visit">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-orange-600" />
                <span>Servicio Técnico</span>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
        <FormMessage />
      </FormItem>
    )}
  />

  <FormField
    control={form.control}
    name="shift"
    render={({ field }) => (
      <FormItem>
        <FormLabel>
          Turno <span className="text-red-500">*</span>
        </FormLabel>
        <Select value={field.value} onValueChange={field.onChange}>
          <FormControl>
            <SelectTrigger className="rounded-full w-full">
              <SelectValue placeholder="Selecciona el turno" />
            </SelectTrigger>
          </FormControl>
          <SelectContent>
            <SelectItem value="morning">
              <div className="flex items-center gap-2">
                <Sun className="h-4 w-4 text-yellow-600" />
                <span>Mañana (8:00 - 12:00)</span>
              </div>
            </SelectItem>
            <SelectItem value="afternoon">
              <div className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-blue-600" />
                <span>Tarde (14:00 - 18:00)</span>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
        <FormMessage />
      </FormItem>
    )}
  />
</div>
  );
}
