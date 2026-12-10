"use client";

import type { Vehicle } from "@/lib/types";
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
import { User as UserIcon } from "lucide-react";
import type { InstallationFormHandle } from "./schedule-installation-form-types";

export function VehicleSection({
  form,
  vehicles,
}: {
  form: InstallationFormHandle;
  vehicles: Vehicle[];
}) {
  return (
<div className="space-y-3 sm:space-y-4">
  <div className="flex items-center gap-2 pb-2 border-b">
    <UserIcon className="h-4 w-4 text-muted-foreground" />
    <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide">
      Vehículo e Instaladores
    </h3>
  </div>

  <div className="grid grid-cols-1 gap-4">
    <FormField
      control={form.control}
      name="vehicleId"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Vehículo</FormLabel>
          <Select
            value={field.value}
            onValueChange={field.onChange}
          >
            <FormControl>
              <SelectTrigger className="rounded-full w-full">
                <SelectValue placeholder="Selecciona vehículo" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value="none">Sin vehículo</SelectItem>
              {vehicles.map((vehicle) => (
                <SelectItem key={vehicle.id} value={vehicle.id}>
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {vehicle.placa} - {vehicle.marca}{" "}
                      {vehicle.modelo}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {vehicle.operators &&
                      vehicle.operators.length > 0
                        ? vehicle.operators
                            .map(
                              (op) =>
                                `${op.firstName} ${op.lastName}`,
                            )
                            .join(", ")
                        : "Sin operadores"}
                    </span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  </div>
</div>
  );
}
