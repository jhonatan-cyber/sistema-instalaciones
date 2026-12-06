"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { ShoppingCart, Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/format-utils";
import { useSaleFormContext } from "../use-sale-form-context";
import { PaymentMethodsField, SalePaymentValue } from "./PaymentMethodsField";

export function SummarySection({
  section = "all",
}: {
  section?: "all" | "payment" | "total";
}) {
  const { form, subtotal, tax, total } = useSaleFormContext();

  return (
    <div className="space-y-5">
      {section !== "total" && (
        <div className="flex items-center gap-2 pb-2 border-b">
          <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Resumen y Pago
          </h3>
        </div>
      )}

      <div className="flex flex-col gap-5">
        {section !== "total" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            <FormField
              control={form.control}
              name="payments"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-muted-foreground" />
                    Métodos de Pago
                  </FormLabel>
                  <FormControl>
                    <PaymentMethodsField
                      value={(field.value ?? []) as SalePaymentValue[]}
                      onChange={(payments) => field.onChange(payments)}
                      total={total}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="discount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descuento ($)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      className="rounded-lg h-11 px-3"
                      {...field}
                      onChange={(e) =>
                        field.onChange(parseFloat(e.target.value) || 0)
                      }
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
                      className="rounded-lg h-11 px-3 text-center"
                      {...field}
                      onChange={(e) =>
                        field.onChange(parseInt(e.target.value) || 0)
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        {section !== "payment" && (
          <div className={section === "total" ? "" : "border-t pt-5"}>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Impuestos (IVA)</span>
                <span className="font-medium">{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between items-center text-sm text-destructive">
                <span>Descuento</span>
                <span className="font-medium">
                  -{formatCurrency(form.watch("discount") || 0)}
                </span>
              </div>

              <Separator className="bg-primary/20" />

              <div className="flex justify-between items-end pt-2">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Total a Pagar
                  </p>
                  <div
                    aria-label="Total a pagar"
                    className="text-3xl font-semibold tracking-tight tabular-nums text-primary"
                  >
                    {formatCurrency(total)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {section !== "total" && (
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Nota de venta{" "}
                <span className="font-normal text-muted-foreground">
                  (opcional)
                </span>
              </FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={3}
                  maxLength={2000}
                  placeholder="Agrega una observación para esta venta"
                  className="resize-y"
                />
              </FormControl>
              <p className="text-xs text-muted-foreground">
                Se mostrará en el detalle y comprobante de la venta.
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
    </div>
  );
}
