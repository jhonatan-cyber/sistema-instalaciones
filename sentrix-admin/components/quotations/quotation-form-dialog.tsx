"use client";

import { FileText } from "lucide-react";
import { Form } from "@/components/ui/form";
import { ModalLayout } from "@/components/ui/modal-layout";
import type { Quotation } from "@/lib/types";
import { QuotationClientSection } from "./quotation-client-section";
import { QuotationProductsSection } from "./quotation-products-section";
import { QuotationSummarySection } from "./quotation-summary-section";
import { useQuotationForm } from "./use-quotation-form";
import { useQuotationFormItems } from "./use-quotation-form-items";
import type { QuotationDraftData } from "./quotation-form-types";

interface QuotationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: Quotation | null;
  initialData?: QuotationDraftData | null;
  onSuccess: (quotation?: Quotation) => void;
}

export function QuotationFormDialog({
  open,
  onOpenChange,
  quotation,
  initialData,
  onSuccess,
}: QuotationFormDialogProps) {
  const {
    form,
    fields,
    append,
    remove,
    clients,
    branches,
    clientOpen,
    setClientOpen,
    selectedClient,
    setSelectedClient,
    currentUser,
    isAdmin,
    filteredProducts,
  } = useQuotationForm({ open, quotation, initialData });

  const items = useQuotationFormItems({
    form,
    quotation,
    itemCount: fields.length,
    append,
    remove,
    currentUser,
    isAdmin,
    onSuccess,
    onOpenChange,
    setSelectedClient,
    setClientOpen,
  });

  const isSubmitting = items.isSubmitting;

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={quotation ? "Editar Cotización" : "Nueva Cotización"}
      description={
        quotation
          ? "Modifica la información de la cotización"
          : "Completa los datos para crear una nueva cotización"
      }
      icon={<FileText className="h-5 w-5" />}
      maxWidth="6xl"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          disabled: isSubmitting,
          className: "min-w-[120px] rounded-full w-full sm:w-auto",
          variant: "outline",
        },
        {
          label: isSubmitting
            ? "Guardando..."
            : quotation
              ? "Actualizar"
              : "Agregar",
          onClick: () => {
            const form_element = document.getElementById("quotation-form");
            if (form_element instanceof HTMLFormElement) {
              form_element.dispatchEvent(
                new Event("submit", { cancelable: true, bubbles: true }),
              );
            }
          },
          disabled: isSubmitting,
          className:
            "min-w-[120px] bg-green-600 hover:bg-green-700 text-white rounded-full w-full sm:w-auto",
        },
      ]}
    >
      <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-4 sm:space-y-5">
        <Form {...form}>
          <form
            id="quotation-form"
            onSubmit={form.handleSubmit(items.onSubmit)}
            className="space-y-4 sm:space-y-5"
          >
            <QuotationClientSection
              form={form}
              clients={clients}
              branches={branches}
              clientOpen={clientOpen}
              setClientOpen={setClientOpen}
              selectedClient={selectedClient}
              isAdmin={isAdmin}
              currentUserBranchId={currentUser?.branchId}
              onClientSelect={items.handleClientSelect}
              onClientManualInput={items.handleClientManualInput}
            />
            <QuotationProductsSection
              form={form}
              fields={fields}
              filteredProducts={filteredProducts}
              products={filteredProducts}
              selectedProductIds={items.selectedProductIds}
              productOpen={items.productOpen}
              setProductOpen={items.setProductOpen}
              onProductSelect={items.handleProductSelect}
              onProductManualInput={items.handleProductManualInput}
              onAddItem={items.handleAddItem}
              onRemoveItem={items.handleRemoveItem}
            />
            <QuotationSummarySection
              form={form}
              subtotal={items.subtotal}
              tax={items.tax}
              total={items.total}
              watchShippingCost={items.watchShippingCost}
              watchInstallationCost={items.watchInstallationCost}
              watchIva={items.watchIva}
              watchDiscount={items.watchDiscount}
            />
          </form>
        </Form>
      </div>
    </ModalLayout>
  );
}
