"use client";

import { useEffect, type ReactNode } from "react";
import { Boxes, Package, PlusCircle, ShieldCheck, Truck } from "lucide-react";

import { Form } from "@/components/ui/form";
import { ModalLayout } from "@/components/ui/modal-layout";
import { CurrentProductDisplay } from "./current-product-display";
import { ProductSelector } from "./product-selector";
import { useAssignProduct } from "@/hooks/use-assign-product";
import type { VehicleProduct } from "@/lib/types";

interface AssignProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicleId: string;
  vehicleName: string;
  assignment?: VehicleProduct | null;
  onSuccess: (vps: VehicleProduct[]) => void;
}

function SummaryChip({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-background/80 px-4 py-3 shadow-sm">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-2 text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

export function AssignProductDialog({
  open,
  onOpenChange,
  vehicleId,
  vehicleName,
  assignment,
  onSuccess,
}: AssignProductDialogProps) {
  const {
    form,
    fields,
    products,
    branches,
    sourceStock,
    isLoadingSourceStock,
    isQuantityDisabled,
    isSubmitting,
    isLoadingProducts,
    productOpen,
    setProductOpen,
    fetchProducts,
    onSubmit,
    handleAddProduct,
    handleRemoveProduct,
    getAvailableProducts,
    isEditMode,
  } = useAssignProduct({
    vehicleId,
    assignment,
    onSuccess,
    onClose: () => onOpenChange(false),
  });

  useEffect(() => {
    if (open) {
      fetchProducts();
    }
  }, [open]);

  const formId = "assign-product-form";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? "Aumentar stock del vehículo" : "Asignar productos al vehículo"}
      description={vehicleName}
      icon={isEditMode ? <PlusCircle className="h-4 w-4" /> : <Package className="h-4 w-4" />}
      maxWidth="2xl"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      formId={formId}
      isSubmitting={isSubmitting}
      submitLabel={isEditMode ? "Aumentar stock" : "Asignar productos"}
      cancelLabel="Cancelar"
      scrollable={true}
      maxScrollHeight="calc(85vh - 180px)"
      className="max-h-[90vh] overflow-x-hidden"
      contentClassName="overflow-visible"
    >
      <div className="space-y-5">
        <div className="relative overflow-hidden rounded-[28px] border border-border/60 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 p-5 text-white shadow-xl">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.18),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(34,211,238,0.22),transparent_28%)]" />
          <div className="relative space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-cyan-100">
              <Truck className="h-3.5 w-3.5" />
              Inventario móvil
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight">
                {isEditMode ? "Abastecé este producto" : "Prepara productos para este vehículo"}
              </h2>
              <p className="max-w-2xl text-sm text-slate-200">
                {isEditMode
                  ? "Seleccioná origen y cantidad para aumentar stock. Se registra usuario, fecha y hora del movimiento."
                  : "Selecciona productos del depósito central y define cuántas unidades viajarán en este vehículo."}
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <SummaryChip
                icon={<Truck className="h-3.5 w-3.5" />}
                label="Vehículo"
                value={vehicleName}
              />
              <SummaryChip
                icon={<Boxes className="h-3.5 w-3.5" />}
                label="Disponibles"
                value={
                  isLoadingProducts
                    ? "Cargando productos..."
                    : `${products.length} opciones listas para asignar`
                }
              />
              <SummaryChip
                icon={<ShieldCheck className="h-3.5 w-3.5" />}
                label="Modo"
                value={isEditMode ? "Abastecimiento manual" : "Asignación inicial"}
              />
            </div>
          </div>
        </div>

        <Form {...form}>
          <form id={formId} onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            {!isEditMode ? (
              <ProductSelector
                control={form.control}
                fields={fields}
                products={products}
                isLoadingProducts={isLoadingProducts}
                productOpen={productOpen}
                setProductOpen={setProductOpen}
                onAddProduct={handleAddProduct}
                onRemoveProduct={handleRemoveProduct}
                getAvailableProducts={getAvailableProducts}
              />
            ) : (
              assignment && (
                <CurrentProductDisplay
                  control={form.control}
                  assignment={assignment}
                  branches={branches}
                  sourceStock={sourceStock}
                  isLoadingSourceStock={isLoadingSourceStock}
                  isQuantityDisabled={isQuantityDisabled}
                />
              )
            )}
          </form>
        </Form>
      </div>
    </ModalLayout>
  );
}
