"use client";

import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { ClipboardList } from "lucide-react";
import { formatCurrency } from "@/lib/format-utils";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { QuotationFormHandle } from "./quotation-form-types";

export interface QuotationSummarySectionProps {
  form: QuotationFormHandle;
  subtotal: number;
  tax: number;
  total: number;
  watchShippingCost: number;
  watchInstallationCost: number;
  watchIva: number;
  watchDiscount: number;
}

export function QuotationSummarySection({
  form,
  subtotal,
  tax,
  total,
  watchShippingCost,
  watchInstallationCost,
  watchIva,
  watchDiscount,
}: QuotationSummarySectionProps) {
  return (
    <>
{/* Resumen y Vigencia */}
<div className="space-y-4">
  <div className="flex items-center gap-2 pb-2 border-b">
    <ClipboardList className="h-4 w-4 text-muted-foreground" />
    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
      Resumen y Vigencia
    </h3>
  </div>

  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
    <div className="rounded-xl border bg-muted/30 p-4 space-y-3 text-sm font-medium">
      <div className="flex items-center justify-between">
        <span>Subtotal Productos</span>
        <span>{formatCurrency(subtotal)}</span>
      </div>
      {watchShippingCost > 0 && (
        <div className="flex items-center justify-between">
          <span>Costo de Envío</span>
          <span>{formatCurrency(watchShippingCost || 0)}</span>
        </div>
      )}
      {watchInstallationCost > 0 && (
        <div className="flex items-center justify-between">
          <span>Costo de Instalación</span>
          <span>{formatCurrency(watchInstallationCost || 0)}</span>
        </div>
      )}
      <div className="flex items-center justify-between">
        <span>Subtotal</span>
        <span>
          {formatCurrency(
            subtotal +
              (watchShippingCost || 0) +
              (watchInstallationCost || 0),
          )}
        </span>
      </div>
      {watchIva > 0 && (
        <div className="flex items-center justify-between">
          <span>IVA ({watchIva}%)</span>
          <span>{formatCurrency(tax)}</span>
        </div>
      )}
      {watchDiscount > 0 && (
        <div className="flex items-center justify-between">
          <span>Descuento</span>
          <span className="text-red-600">
            -{formatCurrency(watchDiscount || 0)}
          </span>
        </div>
      )}
      <div className="flex items-center justify-between text-primary font-semibold text-base border-t pt-2">
        <span>Total</span>
        <span>{formatCurrency(total)}</span>
      </div>
    </div>

    <div className="space-y-4">
      <FormField
        control={form.control}
        name="discount"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Descuento</FormLabel>
            <FormControl>
              <Input
                type="number"
                min="0"
                step="0.01"
                className="rounded-full"
                {...field}
                value={field.value || 0}
                onFocus={(e) => {
                  if (field.value === 0) {
                    e.target.select();
                  }
                }}
                onChange={(e) => {
                  const value =
                          parseFloat(e.target.value) || 0;
                  field.onChange(value);
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="shippingCost"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Costo de Envío</FormLabel>
            <FormControl>
              <Input
                type="number"
                min="0"
                step="0.01"
                className="rounded-full"
                {...field}
                value={field.value || 0}
                onFocus={(e) => {
                  if (field.value === 0) {
                    e.target.select();
                  }
                }}
                onChange={(e) => {
                  const value =
                          parseFloat(e.target.value) || 0;
                  field.onChange(value);
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="installationCost"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Costo de Instalación</FormLabel>
            <FormControl>
              <Input
                type="number"
                min="0"
                step="0.01"
                className="rounded-full"
                {...field}
                value={field.value || 0}
                onFocus={(e) => {
                  if (field.value === 0) {
                    e.target.select();
                  }
                }}
                onChange={(e) => {
                  const value =
                          parseFloat(e.target.value) || 0;
                  field.onChange(value);
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="iva"
        render={({ field }) => (
          <FormItem>
            <FormLabel>IVA (%)</FormLabel>
            <FormControl>
              <Input
                type="number"
                min="0"
                max="100"
                step="0.01"
                className="rounded-full"
                {...field}
                value={field.value ?? 0}
                onChange={(e) => {
                  const value =
                          parseFloat(e.target.value) || 0;
                  field.onChange(value);
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="validUntil"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              Válida hasta <span className="text-red-500">*</span>
            </FormLabel>
            <Popover>
              <PopoverTrigger asChild>
                <FormControl>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full rounded-full justify-start text-left font-normal",
                      !field.value && "text-muted-foreground",
                    )}
                  >
                    {field.value ? (
                      field.value.toLocaleDateString("es-ES", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })
                    ) : (
                      <span>dd/mm/aaaa</span>
                    )}
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent
                className="w-auto p-0 z-10000 pointer-events-auto"
                align="start"
              >
                <Calendar
                  mode="single"
                  selected={field.value}
                  onSelect={field.onChange}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  </div>

  <FormField
    control={form.control}
    name="installationDetail"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Detalle de Instalación</FormLabel>
        <FormControl>
          <Textarea
            placeholder="Descripción detallada de la instalación..."
            className="rounded-lg min-h-20"
            {...field}
            value={field.value || ""}
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />

  <FormField
    control={form.control}
    name="notes"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Detalle de Cotización</FormLabel>
        <FormControl>
          <Textarea
            placeholder="Condiciones adicionales, entregas, términos y condiciones, etc."
            className="rounded-lg min-h-[90px]"
            {...field}
            value={field.value || ""}
          />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
</div>
    </>
  );
}
