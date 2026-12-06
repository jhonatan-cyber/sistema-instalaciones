import { SupplierFormDialog } from "@/components/suppliers/supplier-form-dialog";
import { SupplierDetailsDialog } from "@/components/suppliers/supplier-details-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Trash2, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Supplier } from "@/lib/types";

interface SuppliersDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedSupplier: Supplier | null;
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  supplierToDelete: Supplier | null;
  toggleDialogOpen: boolean;
  onToggleDialogOpenChange: (open: boolean) => void;
  onToggleConfirm: () => void;
  isToggling: boolean;
  nextActive: boolean;
  supplierToToggle: Supplier | null;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  onToggleActive: (supplier: Supplier, active: boolean) => void;
  canEdit: boolean;
  canDelete: boolean;
  canToggleStatus: boolean;
}

export function SuppliersDialogs({
  formOpen,
  onFormOpenChange,
  selectedSupplier,
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  supplierToDelete,
  toggleDialogOpen,
  onToggleDialogOpenChange,
  onToggleConfirm,
  isToggling,
  nextActive,
  supplierToToggle,
  detailsOpen,
  onDetailsOpenChange,
  onEdit,
  onDelete,
  onToggleActive,
  canEdit,
  canDelete,
  canToggleStatus,
}: SuppliersDialogsProps) {
  return (
    <>
      <SupplierFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        supplier={selectedSupplier}
        onSuccess={onFormSuccess}
      />

      <SupplierDetailsDialog
        open={detailsOpen}
        onOpenChange={onDetailsOpenChange}
        supplier={selectedSupplier}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar proveedor?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará el proveedor{" "}
          <span className="font-semibold text-foreground">
            {supplierToDelete?.name}
          </span>
          .
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={toggleDialogOpen}
        onOpenChange={onToggleDialogOpenChange}
        onConfirm={onToggleConfirm}
        isLoading={isToggling}
        title={nextActive ? "¿Activar proveedor?" : "¿Desactivar proveedor?"}
        description={nextActive ? "Confirmación de activación" : "Confirmación de desactivación"}
        icon={nextActive ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
        variant={nextActive ? "success" : "warning"}
        confirmLabel={isToggling ? (nextActive ? "Activando..." : "Desactivando...") : (nextActive ? "Activar" : "Desactivar")}
        cancelLabel="Cancelar"
      >
        {nextActive ? (
          <p>
            Se activará el proveedor{" "}
            <span className="font-semibold text-foreground">
              {supplierToToggle?.name}
            </span>
            .
          </p>
        ) : (
          <p>
            Se desactivará el proveedor{" "}
            <span className="font-semibold text-foreground">
              {supplierToToggle?.name}
            </span>
            . Podrás volver a activarlo más adelante.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
