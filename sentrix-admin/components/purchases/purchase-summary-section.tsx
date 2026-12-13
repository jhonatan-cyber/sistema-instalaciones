import { ClipboardList } from "lucide-react";
import type { UseFormReturn } from "react-hook-form";
import { formatCurrency } from "@/lib/format-utils";
import type { PurchaseInput } from "@/modules/purchases/application/validations/purchase";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";

interface PurchaseSummarySectionProps {
  form: UseFormReturn<PurchaseInput>;
  subtotal: number;
  total: number;
}

export function PurchaseSummarySection({
  form,
  subtotal,
  total,
}: PurchaseSummarySectionProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b">
          <ClipboardList className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Resumen
          </h3>
        </div>
        <div className="space-y-3 bg-muted/30 rounded-lg p-4">
          <div className="flex justify-between text-sm">
            <span>Subtotal:</span>
            <span className="font-medium">{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between text-lg font-semibold pt-2 border-t">
            <span>Total:</span>
            <span className="text-primary">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b">
          <ClipboardList className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Notas
          </h3>
        </div>
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <Textarea
                  placeholder="Notas adicionales sobre la compra..."
                  className="resize-none rounded-lg"
                  rows={4}
                  {...field}
                  value={field.value || ""}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
