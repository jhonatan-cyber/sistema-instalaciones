"use client";

import { useEffect } from "react";
import { Users } from "lucide-react";
import { Form } from "@/components/ui/form";
import { ModalLayout } from "@/components/ui/modal-layout";
import { OperatorSelector } from "./operator-selector";
import { useVehicleForm } from "@/hooks/use-vehicle-form";
import type { Vehicle } from "@/lib/types";

interface AssignOperatorsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicle: Vehicle | null;
  onSuccess: (vehicle: Vehicle) => void;
}

export function AssignOperatorsDialog({
  open,
  onOpenChange,
  vehicle,
  onSuccess,
}: AssignOperatorsDialogProps) {
  const {
    form,
    users,
    isSubmitting,
    fetchUsers,
    onSubmit,
  } = useVehicleForm({
    vehicle,
    onSuccess,
    onClose: () => onOpenChange(false),
    operatorsOnly: true, // Nueva prop para indicar que solo se asignan operadores
  });

  useEffect(() => {
    if (open) {
      fetchUsers();
    }
  }, [open]);

  const formId = "assign-operators-form";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Asignar Encargados"
      description={`Asigna encargados al vehículo ${vehicle?.placa || ""}`}
      icon={<Users className="h-4 w-4 text-primary-foreground" />}
      formId={formId}
      isSubmitting={isSubmitting}
      submitLabel="Asignar Encargados"
      maxWidth="md"
      scrollable={true}
      maxScrollHeight="calc(90vh-180px)"
    >
      <Form {...form}>
        <form
          id={formId}
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
        >
          <div className="space-y-4">
            <div className="bg-muted/50 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-primary rounded-full"></div>
                <span className="text-sm font-medium">Vehículo seleccionado</span>
              </div>
              <div className="text-lg font-semibold">
                {vehicle?.placa} - {vehicle?.marca} {vehicle?.modelo}
              </div>
              {vehicle?.color && (
                <div className="text-sm text-muted-foreground">
                  Color: {vehicle.color}
                </div>
              )}
            </div>
            
            <OperatorSelector control={form.control} users={users} />
          </div>
        </form>
      </Form>
    </ModalLayout>
  );
}
