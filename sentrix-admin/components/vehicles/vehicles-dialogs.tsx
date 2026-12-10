import { VehicleFormDialog } from "@/components/vehicles/vehicle-form-dialog";
import { AssignOperatorsDialog } from "@/components/vehicles/assign-operators-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Trash2, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Vehicle } from "@/lib/types";

interface VehiclesDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedVehicle: Vehicle | null;
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  vehicleToDelete: Vehicle | null;
  toggleDialogOpen: boolean;
  onToggleDialogOpenChange: (open: boolean) => void;
  onToggleConfirm: () => void;
  vehicleToToggle: Vehicle | null;
  nextActive: boolean;
  isToggling: boolean;
  assignOperatorsOpen: boolean;
  onAssignOperatorsOpenChange: (open: boolean) => void;
  vehicleToAssign: Vehicle | null;
  onAssignSuccess: () => void;
}

export function VehiclesDialogs({
  formOpen,
  onFormOpenChange,
  selectedVehicle,
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  vehicleToDelete,
  toggleDialogOpen,
  onToggleDialogOpenChange,
  onToggleConfirm,
  vehicleToToggle,
  nextActive,
  isToggling,
  assignOperatorsOpen,
  onAssignOperatorsOpenChange,
  vehicleToAssign,
  onAssignSuccess,
}: VehiclesDialogsProps) {
  return (
    <>
      <VehicleFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        vehicle={selectedVehicle}
        onSuccess={onFormSuccess}
      />

      <AssignOperatorsDialog
        open={assignOperatorsOpen}
        onOpenChange={onAssignOperatorsOpenChange}
        vehicle={vehicleToAssign}
        onSuccess={onAssignSuccess}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar vehículo?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará el vehículo{" "}
          <span className="font-semibold text-foreground">
            {vehicleToDelete?.placa || vehicleToDelete?.id}
          </span>
          .
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={toggleDialogOpen}
        onOpenChange={onToggleDialogOpenChange}
        onConfirm={onToggleConfirm}
        title={`¿${nextActive ? "Activar" : "Desactivar"} vehículo?`}
        description={`Confirmación de ${nextActive ? "activación" : "desactivación"}`}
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
        <p>
          ¿Estás seguro de que deseas{" "}
          <span className="font-semibold text-foreground">
            {nextActive ? "activar" : "desactivar"}
          </span>{" "}
          el vehículo{" "}
          <span className="font-semibold text-foreground">
            {vehicleToToggle?.placa || vehicleToToggle?.id}
          </span>
          ?
        </p>
      </ConfirmDialog>
    </>
  );
}
