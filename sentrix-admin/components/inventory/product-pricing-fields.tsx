"use client"

import type { Supplier } from "@/lib/types";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { calculateCustomerPrice } from "@/lib/product-pricing";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import type { ProductFormHandle } from "./product-form-types";

export function ProductPricingFields({
  form,
  suppliers,
  priceMultiplier,
}: {
  form: ProductFormHandle;
  suppliers: Supplier[];
  priceMultiplier: number | null;
}) {
  return (
    <>
{/* Fila 4: Precio Compra + Precio Venta */}
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  <FormField
    control={form.control}
    name="purchasePrice"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Precio de Compra *</FormLabel>
        <FormControl>
          <Input
            type="number"
            step="0.01"
            placeholder="0.00"
            className="rounded-full"
            {...field}
            value={field.value || ""}
            onChange={(e) => {
              const value =
                e.target.value === ""
                  ? 0
                  : parseFloat(e.target.value);
              field.onChange(isNaN(value) ? 0 : value);
            }}
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />

  <FormField
    control={form.control}
    name="salePrice"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Precio de Instalador *</FormLabel>
        <FormControl>
          <Input
            type="number"
            step="0.01"
            placeholder="0.00"
            className="rounded-full"
            {...field}
            value={field.value || ""}
            onChange={(e) => {
              const value =
                e.target.value === ""
                  ? 0
                  : parseFloat(e.target.value);
              field.onChange(isNaN(value) ? 0 : value);
            }}
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
</div>

<div className="space-y-2">
  <label
    htmlFor="customer-price-preview"
    className="text-sm font-medium"
  >
    Precio de Cliente (calculado)
  </label>
  <Input
    id="customer-price-preview"
    readOnly
    value={
      priceMultiplier !== null
        ? calculateCustomerPrice(
            form.watch("salePrice") || 0,
            priceMultiplier,
          ).toFixed(2)
        : ""
    }
    placeholder="Cargando configuración..."
  />
  <p className="text-xs text-muted-foreground">
    Precio de instalador × {priceMultiplier ?? "…"}. Cambia el
    multiplicador en Configuraciones → Precios.
  </p>
</div>

{/* Fila 5: Stock Mínimo + Proveedor */}
<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
  <FormField
    control={form.control}
    name="minimumStock"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Stock Mínimo</FormLabel>
        <FormControl>
          <Input
            type="number"
            placeholder="0"
            className="rounded-full"
            {...field}
            value={field.value || ""}
            onChange={(e) => {
              const value =
                e.target.value === ""
                  ? 0
                  : parseInt(e.target.value);
              field.onChange(isNaN(value) ? 0 : value);
            }}
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />

  <FormField
    control={form.control}
    name="supplierId"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Proveedor (opcional)</FormLabel>
        <Select onValueChange={field.onChange} value={field.value?.toString() || "none"}>
          <FormControl>
            <SelectTrigger className="h-10 rounded-full w-full">
              <SelectValue placeholder="Seleccionar proveedor" />
            </SelectTrigger>
          </FormControl>
          <SelectContent>
            <SelectItem value="none">Ninguno</SelectItem>
            {suppliers.map((s) => (
              <SelectItem key={s.id} value={s.id.toString()}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FormMessage />
      </FormItem>
    )}
  />
</div>
    </>
  )
}
