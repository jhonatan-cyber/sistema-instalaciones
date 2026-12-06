import { PurchaseFormDialog } from "@/components/purchases/purchase-form-dialog";
import { PurchaseDetailsDialog } from "@/components/purchases/purchase-details-dialog";
import { ReceivePurchaseDialog } from "@/components/purchases/receive-purchase-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Trash2 } from "lucide-react";
import type { Purchase } from "@/lib/types";

interface PurchasesDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedPurchase: Purchase | null;
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  purchaseToDelete: Purchase | null;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
  purchaseToView: Purchase | null;
  receiveDialogOpen: boolean;
  onReceiveDialogOpenChange: (open: boolean) => void;
  purchaseToReceive: Purchase | null;
}

export function PurchasesDialogs({
  formOpen,
  onFormOpenChange,
  selectedPurchase,
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  purchaseToDelete,
  detailsOpen,
  onDetailsOpenChange,
  purchaseToView,
  receiveDialogOpen,
  onReceiveDialogOpenChange,
  purchaseToReceive,
}: PurchasesDialogsProps) {
  return (
    <>
      <PurchaseFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        purchase={selectedPurchase}
        onSuccess={onFormSuccess}
      />

      <PurchaseDetailsDialog
        open={detailsOpen}
        onOpenChange={onDetailsOpenChange}
        purchase={purchaseToView}
      />

      <ReceivePurchaseDialog
        open={receiveDialogOpen}
        onOpenChange={onReceiveDialogOpenChange}
        purchase={purchaseToReceive}
        onSuccess={onFormSuccess}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar compra?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará la compra{" "}
          <span className="font-semibold text-foreground">
            {purchaseToDelete?.id}
          </span>
          .
        </p>
      </ConfirmDialog>
    </>
  );
}
