import { useState, useEffect } from "react";
import { SaleFormDialog } from "@/components/sales/sale-form-dialog";
import { SaleDetailDialog } from "@/components/sales/sale-detail-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Trash2, XCircle } from "lucide-react";
import type { Sale } from "@/lib/types";
import { formatCurrency } from "@/lib/format-utils";

interface SalesDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedSale: Sale | null;
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  saleToDelete: Sale | null;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
  saleToView: Sale | null;
  cancelDialogOpen: boolean;
  onCancelDialogOpenChange: (open: boolean) => void;
  saleToCancel: Sale | null;
  onCancelConfirm: (refundMethod?: string | null) => void;
}

export function SalesDialogs({
  formOpen,
  onFormOpenChange,
  selectedSale,
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  saleToDelete,
  detailsOpen,
  onDetailsOpenChange,
  saleToView,
  cancelDialogOpen,
  onCancelDialogOpenChange,
  saleToCancel,
  onCancelConfirm,
}: SalesDialogsProps) {
  const [refundMethod, setRefundMethod] = useState<string>("efectivo");

  useEffect(() => {
    if (cancelDialogOpen) setRefundMethod("efectivo");
  }, [cancelDialogOpen]);

  const paymentBreakdown = (() => {
    if (!saleToCancel) return null;
    if (saleToCancel.payments && saleToCancel.payments.length > 0) {
      return saleToCancel.payments.map((p) => `${p.method}: ${formatCurrency(p.amount)}`).join(" + ");
    }
    return `${saleToCancel.paymentMethod} ${formatCurrency(saleToCancel.total)}`;
  })();

  return (
    <>
      <SaleFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        sale={selectedSale}
        onSuccess={onFormSuccess}
      />

      <SaleDetailDialog
        open={detailsOpen}
        onOpenChange={onDetailsOpenChange}
        sale={saleToView}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar venta?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará la venta{" "}
          <span className="font-semibold text-foreground">
            {saleToDelete?.id}
          </span>
          .
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={cancelDialogOpen}
        onOpenChange={onCancelDialogOpenChange}
        onConfirm={() => onCancelConfirm(refundMethod)}
        title="¿Anular venta?"
        description="Confirmación de anulación"
        icon={<XCircle className="h-5 w-5" />}
        variant="warning"
        confirmLabel="Anular"
        cancelLabel="Cancelar"
      >
        <div className="space-y-3">
          <p>
            Se anulará la venta{" "}
            <span className="font-semibold text-foreground">
              {saleToCancel?.id}
            </span>
            .
          </p>
          {paymentBreakdown && (
            <div className="rounded-lg border bg-muted/30 px-3 py-2 text-xs">
              <span className="text-muted-foreground">Método original: </span>
              <span className="font-medium">{paymentBreakdown}</span>
              <span className="text-muted-foreground"> — Total {formatCurrency(saleToCancel?.total ?? 0)}</span>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="refundMethod" className="text-sm font-medium">
              ¿De dónde se descuenta la devolución?
            </Label>
            <Select value={refundMethod} onValueChange={setRefundMethod}>
              <SelectTrigger id="refundMethod" className="w-full">
                <SelectValue placeholder="Seleccionar método" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="efectivo">Efectivo (caja)</SelectItem>
                <SelectItem value="qr">QR</SelectItem>
                <SelectItem value="transferencia">Transferencia</SelectItem>
                <SelectItem value="tarjeta">Tarjeta</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Se revertirá el ingreso original y se registrará un egreso de {formatCurrency(saleToCancel?.total ?? 0)} en {refundMethod}.
            </p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm">
            <p className="font-medium text-amber-800 mb-2">Al anular esta venta:</p>
            <ul className="text-amber-700 space-y-1">
              <li>• Se devolverá el stock de todos los productos</li>
              <li>• Se registrará la devolución del dinero en caja</li>
              <li>• El estado cambiará a "Cancelada"</li>
            </ul>
          </div>
        </div>
      </ConfirmDialog>
    </>
  );
}
