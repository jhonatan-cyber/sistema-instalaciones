"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DollarSign, Calendar, User, ShoppingBag, Wrench } from "lucide-react";
import { formatCurrency } from "@/lib/format-utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { Commission } from "@/lib/types";

interface CommissionPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  commission: Commission | null;
  onSuccess: () => void;
}

export function CommissionPaymentDialog({
  open,
  onOpenChange,
  commission,
  onSuccess,
}: CommissionPaymentDialogProps) {
  const handleConfirmPayment = async () => {
    if (!commission) return;

    try {
      // Aquí iría la lógica para procesar el pago
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      }
  };

  if (!commission) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[95vw] sm:w-full max-w-2xl max-h-[90vh] overflow-hidden p-0"
      >
        <DialogHeader className="bg-gradient-to-r from-primary to-primary/90 text-primary-foreground px-6 py-5 -mx-6 -mt-6 mb-4">
          <div className="flex items-center gap-3 px-6 pt-6">
            <div>
              <DialogTitle className="text-xl font-semibold">
                Confirmar Pago de Comisión
              </DialogTitle>
              <DialogDescription className="text-primary-foreground/80 mt-1">
                Verifica los detalles antes de confirmar el pago
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="modal-body-scroll overflow-y-auto max-h-[calc(90vh-200px)] px-6 py-4 space-y-5">
          <div className="p-4 rounded-lg bg-muted/50 space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Comisión ID:</span>
              <span className="font-medium">#{commission.id.slice(0, 8)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vendedor:</span>
              <span className="font-medium">
                {commission.seller?.firstName || commission.sellerName || "N/A"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Rol:</span>
              <Badge variant="outline" className="text-xs">
                {commission.seller?.role || "Vendedor"}
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Estado:</span>
              <div className="flex items-center gap-1">
                <Badge
                  variant={
                    commission.status === "paid" ? "default" : "secondary"
                  }
                  className="text-xs"
                >
                  {commission.status === "paid" ? "Pagada" : "Pendiente"}
                </Badge>
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Venta:</span>
              <span className="font-medium">
                #{commission.sale?.id?.slice(0, 8) || "N/A"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cliente:</span>
              <span className="font-medium">
                {commission.sale?.client?.firstName}{" "}
                {commission.sale?.client?.lastName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fecha:</span>
              <span className="font-medium">
                {format(new Date(commission.date), "dd/MM/yyyy HH:mm", {
                  locale: es,
                })}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-lg border-2 border-primary/20 bg-primary/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/20 border border-primary/30">
                  <DollarSign className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Monto a Pagar</p>
                  <p className="text-2xl font-bold text-primary">
                    {formatCurrency(commission.amount)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t bg-muted/30 px-6 py-4">
          <div className="flex flex-col sm:flex-row justify-end gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto order-last sm:order-first">
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmPayment}
              className="bg-primary hover:bg-primary/90 w-full sm:w-auto"
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Confirmar Pago
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
