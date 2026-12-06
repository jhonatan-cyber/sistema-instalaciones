"use client";

import { Control } from "react-hook-form";
import { VehicleInput } from "@/modules/vehicles/application/validations/vehicle";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface VehicleFormFieldsProps {
  control: Control<VehicleInput>;
}

export function VehicleFormFields({ control }: VehicleFormFieldsProps) {
  return (
    <>
      {/* Primera fila: Placa y Marca */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={control}
          name="placa"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Placa *</FormLabel>
              <FormControl>
                <Input
                  placeholder="ABC-123"
                  className="rounded-full uppercase font-bold"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="marca"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Marca *</FormLabel>
              <FormControl>
                <Input
                  placeholder="Toyota, Nissan, etc."
                  className="rounded-full"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Segunda fila: Modelo, Color y Año */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FormField
          control={control}
          name="modelo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Modelo *</FormLabel>
              <FormControl>
                <Input
                  placeholder="Hilux, Frontier, etc."
                  className="rounded-full"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="color"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Color</FormLabel>
              <FormControl>
                <Input
                  placeholder="Blanco, Gris, Rojo..."
                  className="rounded-full"
                  {...field}
                  value={field.value ?? ""}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="anio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Año</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  placeholder="2022"
                  className="rounded-full"
                  {...field}
                  value={field.value ?? ""}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      {/* Descripción */}
      <FormField
        control={control}
        name="descripcion"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Descripción / Observaciones</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Detalles adicionales del vehículo"
                className="min-h-[80px]"
                {...field}
                value={field.value ?? ""}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}