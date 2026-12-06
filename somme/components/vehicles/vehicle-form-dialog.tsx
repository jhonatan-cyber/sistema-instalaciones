"use client";

import { useEffect } from "react";
import { Truck } from "lucide-react";
import { Form } from "@/components/ui/form";
import { ModalLayout } from "@/components/ui/modal-layout";
import { VehicleFormFields } from "./vehicle-form-fields";
import { useVehicleForm } from "@/hooks/use-vehicle-form";
import type { Vehicle } from "@/lib/types";

interface VehicleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle?: Vehicle | null;
  onSuccess: (vehicle: Vehicle) => void;
}

export function VehicleFormDialog({
  open,
  onOpenChange,
  vehicle,
  onSuccess,
}: VehicleFormDialogProps) {
  const {
    form,
    isSubmitting,
    onSubmit,
    isEditMode,
  } = useVehicleForm({
    vehicle,
    onSuccess,
    onClose: () => onOpenChange(false),
  });

  const formId = "vehicle-dialog-form";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? "Editar Vehículo" : "Nuevo Vehículo"}
      description={
        isEditMode
          ? "Modifica la información del vehículo"
          : "Completa el formulario para agregar un nuevo vehículo"
      }
      icon={<Truck className="h-4 w-4 text-primary-foreground" />}
      formId={formId}
      isSubmitting={isSubmitting}
      submitLabel={isEditMode ? "Actualizar" : "Registrar"}
    >
      <Form {...form}>
        <form
          id={formId}
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
        >
          <VehicleFormFields control={form.control} />
        </form>
      </Form>
    </ModalLayout>
  );
}