import { ClientFormDialog } from "@/components/clients/client-form-dialog";
import { ClientDetailsDialog } from "@/components/clients/client-details-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Trash2, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Client } from "@/lib/types";

interface ClientsDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedClient: Client | null;
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  clientToDelete: Client | null;
  toggleDialogOpen: boolean;
  onToggleDialogOpenChange: (open: boolean) => void;
  onToggleConfirm: () => void;
  isToggling: boolean;
  nextActive: boolean;
  clientToToggle: Client | null;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
}

export function ClientsDialogs({
  formOpen,
  onFormOpenChange,
  selectedClient,
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  clientToDelete,
  toggleDialogOpen,
  onToggleDialogOpenChange,
  onToggleConfirm,
  isToggling,
  nextActive,
  clientToToggle,
  detailsOpen,
  onDetailsOpenChange,
}: ClientsDialogsProps) {
  return (
    <>
      <ClientFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        client={selectedClient}
        onSuccess={onFormSuccess}
      />

      <ClientDetailsDialog
        open={detailsOpen}
        onOpenChange={onDetailsOpenChange}
        client={selectedClient}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar cliente?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará el cliente{" "}
          <span className="font-semibold text-foreground">
            {clientToDelete
              ? `${clientToDelete.firstName} ${clientToDelete.lastName}`
              : ""}
          </span>
          .
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={toggleDialogOpen}
        onOpenChange={onToggleDialogOpenChange}
        onConfirm={onToggleConfirm}
        isLoading={isToggling}
        title={nextActive ? "¿Activar cliente?" : "¿Desactivar cliente?"}
        description={
          nextActive
            ? "Confirmación de activación"
            : "Confirmación de desactivación"
        }
        icon={
          nextActive ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : (
            <AlertTriangle className="h-5 w-5" />
          )
        }
        variant={nextActive ? "success" : "warning"}
        confirmLabel={
          isToggling
            ? nextActive
              ? "Activando..."
              : "Desactivando..."
            : nextActive
              ? "Activar"
              : "Desactivar"
        }
        cancelLabel="Cancelar"
      >
        {nextActive ? (
          <p>
            Se activará el cliente{" "}
            <span className="font-semibold text-foreground">
              {clientToToggle
                ? `${clientToToggle.firstName} ${clientToToggle.lastName}`
                : ""}
            </span>
            .
          </p>
        ) : (
          <p>
            Se desactivará el cliente{" "}
            <span className="font-semibold text-foreground">
              {clientToToggle
                ? `${clientToToggle.firstName} ${clientToToggle.lastName}`
                : ""}
            </span>
            . Podrás volver a activarlo más adelante.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
