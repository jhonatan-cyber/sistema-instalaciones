"use client";

import { Box, PackageCheck } from "lucide-react";
import { Control } from "react-hook-form";

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { VehicleProduct } from "@/lib/types";
import { AssignInput } from "@/hooks/use-assign-product";

interface CurrentProductDisplayProps {
  control: Control<AssignInput>;
  assignment: VehicleProduct;
  branches: Array<{ id: string; name: string; type?: string | null }>;
  sourceStock: number | null;
  isLoadingSourceStock: boolean;
  isQuantityDisabled: boolean;
}

export function CurrentProductDisplay({
  control,
  assignment,
  branches,
  sourceStock,
  isLoadingSourceStock,
  isQuantityDisabled,
}: CurrentProductDisplayProps) {
  return (
    <div className="space-y-5">
      <div className="rounded-[24px] border border-border/60 bg-gradient-to-br from-background via-background to-muted/20 p-5 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl border border-border/60 bg-muted/50 p-3 text-primary">
            <PackageCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Producto actual
            </p>
            <p className="truncate text-lg font-semibold">{assignment.product?.name}</p>
            <p className="truncate text-sm text-muted-foreground">{assignment.product?.code}</p>
            {assignment.product?.model && (
              <p className="truncate text-sm text-muted-foreground">Modelo: {assignment.product.model}</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-background p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
            <Box className="h-3.5 w-3.5" />
            Estado actual
          </div>
          <p className="mt-3 text-3xl font-semibold">{assignment.stock}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Unidades asignadas actualmente a este vehículo.
          </p>
        </div>

        <FormField
          control={control}
          name="products.0.stock"
          render={({ field }) => (
            <FormItem className="rounded-2xl border border-border/60 bg-background p-4 shadow-sm">
              <FormLabel>Cantidad a aumentar</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min={1}
                  placeholder="1"
                  className="mt-2 h-12 w-full rounded-2xl"
                  disabled={isQuantityDisabled}
                  {...field}
                />
              </FormControl>
              <p className="text-sm text-muted-foreground">
                {isQuantityDisabled
                  ? "Sin stock disponible en origen. No podés aumentar."
                  : "Esta cantidad se SUMA al stock actual del vehículo."}
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="sourceBranchId"
          render={({ field }) => (
            <FormItem className="rounded-2xl border border-border/60 bg-background p-4 shadow-sm md:col-span-2">
              <FormLabel>Sucursal / Depósito origen</FormLabel>
              <Select value={field.value || ""} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className="mt-2 h-12 w-full rounded-2xl">
                    <SelectValue placeholder="Seleccioná origen" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name} {branch.type === "warehouse" ? "(Depósito)" : "(Sucursal)"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="rounded-2xl border border-border/60 bg-background p-4 shadow-sm md:col-span-2">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Stock disponible en origen seleccionado
          </p>
          <p className="mt-2 text-2xl font-semibold">
            {isLoadingSourceStock ? "Cargando..." : `${sourceStock ?? "-"} unidades`}
          </p>
        </div>
      </div>
    </div>
  );
}
