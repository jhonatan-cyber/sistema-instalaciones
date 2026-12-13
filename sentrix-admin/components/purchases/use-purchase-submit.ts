import { createElement, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";
import { apiFetchJson } from "@/lib/api-config";
import { formatCurrency } from "@/lib/format-utils";
import type { Purchase } from "@/lib/types";
import type { PurchaseInput } from "@/modules/purchases/application/validations/purchase";

interface UsePurchaseSubmitOptions {
  purchase?: Purchase | null;
  onSuccess: () => void;
  onOpenChange: (open: boolean) => void;
}

export function usePurchaseSubmit({
  purchase,
  onSuccess,
  onOpenChange,
}: UsePurchaseSubmitOptions) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (data: PurchaseInput) => {
    try {
      setIsSubmitting(true);

      if (!data.items || data.items.length === 0) {
        toast.error("Debes agregar al menos un producto a la compra");
        return;
      }

      const invalidItems = data.items.filter((item) => !item.productId);
      if (invalidItems.length > 0) {
        toast.error(
          "Todos los productos deben ser seleccionados de la base de datos",
        );
        return;
      }

      const items = data.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        price: item.price,
        subtotal: item.subtotal,
      }));

      const purchaseData: PurchaseInput = {
        date:
          typeof data.date === "string"
            ? data.date
            : format(data.date, "yyyy-MM-dd'T'HH:mm:ss"),
        supplierId: data.supplierId,
        buyerUserId: data.buyerUserId,
        branchId: data.branchId,
        items,
        subtotal: data.subtotal,
        tax: 0,
        total: data.total,
        paymentMethod: data.paymentMethod,
        notes: data.notes || null,
        status: (purchase?.status ||
          data.status ||
          "borrador") as PurchaseInput["status"],
      };

      const url = purchase ? `/api/purchases/${purchase.id}` : "/api/purchases";
      const method = purchase ? "PUT" : "POST";

      await apiFetchJson<Purchase>(url, {
        method,
        body: JSON.stringify(purchaseData),
      });

      toast.success(
        purchase
          ? "Compra actualizada correctamente"
          : "Compra registrada correctamente",
        {
          description: `Total: ${formatCurrency(purchaseData.total)}`,
          icon: createElement(CheckCircle2, { className: "h-5 w-5" }),
        },
      );

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Error desconocido";

      toast.error("Error al guardar compra", {
        description: errorMessage,
        icon: createElement(AlertCircle, { className: "h-5 w-5" }),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return { isSubmitting, onSubmit };
}
