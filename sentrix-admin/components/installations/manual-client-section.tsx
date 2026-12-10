"use client";

import type { FormEvent } from "react";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MapPin, Phone, User as UserIcon } from "lucide-react";
import type { InstallationFormHandle } from "./schedule-installation-form-types";

export function ManualClientSection({ form }: { form: InstallationFormHandle }) {
  const onNameChange = (field: { onChange: (v: string) => void }) => (e: FormEvent<HTMLInputElement>) => {
    const capitalizedValue = e.currentTarget.value
      .toLowerCase()
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
    field.onChange(capitalizedValue);
  };
  return (
<div className="space-y-3 sm:space-y-4">
  <div className="flex items-center justify-between pb-2 border-b">
    <div className="flex items-center gap-2">
      <UserIcon className="h-4 w-4 text-muted-foreground" />
      <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
        Datos del Cliente
      </h3>
    </div>
    <span className="text-[10px] sm:text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
      Requerido
    </span>
  </div>

  <div className="grid grid-cols-1 gap-3 sm:gap-4">
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
      <FormField
        control={form.control}
        name="manualClientName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              Nombre del cliente <span className="text-red-500">*</span>
            </FormLabel>
            <FormControl>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Nombre completo del cliente"
                  className="pl-10 rounded-full w-full"
                  {...field}
                  onChange={onNameChange(field)}
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="manualClientCi"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              CI <span className="text-red-500">*</span>
            </FormLabel>
            <FormControl>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="CI del cliente"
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

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
      <FormField
        control={form.control}
        name="manualClientPhone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              Teléfono <span className="text-red-500">*</span>
            </FormLabel>
            <FormControl>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  type="tel"
                  placeholder="Teléfono de contacto"
                  className="pl-10 rounded-full w-full"
                  {...field}
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="manualClientAddress"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              Dirección <span className="text-red-500">*</span>
            </FormLabel>
            <FormControl>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Dirección de instalación"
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

    <div className="grid grid-cols-1 gap-3 sm:gap-4">
    </div>
  </div>
</div>
  );
}
