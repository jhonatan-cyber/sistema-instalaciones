import { CashRecordFormDialog } from "@/components/cash/cash-record-form-dialog";
import { CashRecordDetailsDialog } from "@/components/cash/cash-record-details-dialog";
import { CashCloseDialog } from "@/components/cash/cash-close-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Trash2 } from "lucide-react";
import type { CashRecord } from "@/lib/types";

interface CashDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedRecord: CashRecord | null;
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  recordToDelete: CashRecord | null;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
  recordToView: CashRecord | null;
  closeDialogOpen: boolean;
  onCloseDialogOpenChange: (open: boolean) => void;
  recordToClose: CashRecord | null;
}

export function CashDialogs({
  formOpen,
  onFormOpenChange,
  selectedRecord,
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  recordToDelete,
  detailsOpen,
  onDetailsOpenChange,
  recordToView,
  closeDialogOpen,
  onCloseDialogOpenChange,
  recordToClose,
}: CashDialogsProps) {
  return (
    <>
      <CashRecordFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        record={selectedRecord}
        onSuccess={onFormSuccess}
      />

      <CashRecordDetailsDialog
        open={detailsOpen}
        onOpenChange={onDetailsOpenChange}
        record={recordToView}
      />

      <CashCloseDialog
        open={closeDialogOpen}
        onOpenChange={onCloseDialogOpenChange}
        record={recordToClose}
        onSuccess={onFormSuccess}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar registro?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará el registro{" "}
          <span className="font-semibold text-foreground">
            {recordToDelete?.id}
          </span>
          .
        </p>
      </ConfirmDialog>
    </>
  );
}
