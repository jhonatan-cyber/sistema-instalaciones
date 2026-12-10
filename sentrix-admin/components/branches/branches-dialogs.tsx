import { BranchFormDialog } from "@/components/branches/branch-form-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Trash2, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Branch } from "@/lib/types";

interface BranchesDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedBranch: Branch | null;
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  branchToDelete: Branch | null;
  toggleDialogOpen: boolean;
  onToggleDialogOpenChange: (open: boolean) => void;
  onToggleConfirm: () => void;
  isToggling: boolean;
  nextActive: boolean;
  branchToToggle: Branch | null;
}

export function BranchesDialogs({
  formOpen,
  onFormOpenChange,
  selectedBranch,
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  branchToDelete,
  toggleDialogOpen,
  onToggleDialogOpenChange,
  onToggleConfirm,
  isToggling,
  nextActive,
  branchToToggle,
}: BranchesDialogsProps) {
  return (
    <>
      <BranchFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        branch={selectedBranch}
        onSuccess={onFormSuccess}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar sucursal?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará la sucursal{" "}
          <span className="font-semibold text-foreground">{branchToDelete?.name}</span>.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={toggleDialogOpen}
        onOpenChange={onToggleDialogOpenChange}
        onConfirm={onToggleConfirm}
        isLoading={isToggling}
        title={nextActive ? "¿Activar sucursal?" : "¿Desactivar sucursal?"}
        description={nextActive ? "Confirmación de activación" : "Confirmación de desactivación"}
        icon={nextActive ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
        variant={nextActive ? "success" : "warning"}
        confirmLabel={isToggling ? (nextActive ? "Activando..." : "Desactivando...") : (nextActive ? "Activar" : "Desactivar")}
        cancelLabel="Cancelar"
      >
        {nextActive ? (
          <p>
            Se activará la sucursal{" "}
            <span className="font-semibold text-foreground">{branchToToggle?.name}</span>.
          </p>
        ) : (
          <p>
            Se desactivará la sucursal{" "}
            <span className="font-semibold text-foreground">{branchToToggle?.name}</span>. Podrás volver a activarla más adelante.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
