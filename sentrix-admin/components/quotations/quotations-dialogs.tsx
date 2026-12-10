import { QuotationFormDialog } from "@/components/quotations/quotation-form-dialog";
import { QuotationDetailDialog } from "@/components/quotations/quotation-detail-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SaleFormDialog } from "@/components/sales/sale-form-dialog";
import { Trash2 } from "lucide-react";
import type { Quotation } from "@/lib/types";

interface QuotationsDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedQuotation: Quotation | null;
  onFormSuccess: () => void;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
  quotationToView: Quotation | null;
  saleFormOpen: boolean;
  onSaleFormOpenChange: (open: boolean) => void;
  quotationToConvert: Quotation | null;
  onSaleFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  quotationToDelete: Quotation | null;
}

export function QuotationsDialogs({
  formOpen,
  onFormOpenChange,
  selectedQuotation,
  onFormSuccess,
  detailsOpen,
  onDetailsOpenChange,
  quotationToView,
  saleFormOpen,
  onSaleFormOpenChange,
  quotationToConvert,
  onSaleFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  quotationToDelete,
}: QuotationsDialogsProps) {
  return (
    <>
      <QuotationFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        quotation={selectedQuotation}
        onSuccess={onFormSuccess}
      />

      <QuotationDetailDialog
        open={detailsOpen}
        onOpenChange={onDetailsOpenChange}
        quotation={quotationToView}
      />

      <SaleFormDialog
        open={saleFormOpen}
        onOpenChange={onSaleFormOpenChange}
        sale={null}
        quotation={quotationToConvert}
        onSuccess={onSaleFormSuccess}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar cotización?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará la cotización{" "}
          <span className="font-semibold text-foreground">
            {quotationToDelete?.id}
          </span>
          .
        </p>
      </ConfirmDialog>
    </>
  );
}
