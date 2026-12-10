import { ExpenseFormDialog } from "@/components/expenses/expense-form-dialog";
import { ExpenseDetailsDialog } from "@/components/expenses/expense-details-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Trash2 } from "lucide-react";
import type { Expense } from "@/lib/types";

interface ExpensesDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedExpense: Expense | null;
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  expenseToDelete: Expense | null;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
  expenseToView: Expense | null;
}

export function ExpensesDialogs({
  formOpen,
  onFormOpenChange,
  selectedExpense,
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  expenseToDelete,
  detailsOpen,
  onDetailsOpenChange,
  expenseToView,
}: ExpensesDialogsProps) {
  return (
    <>
      <ExpenseFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        expense={selectedExpense}
        onSuccess={onFormSuccess}
      />

      <ExpenseDetailsDialog
        open={detailsOpen}
        onOpenChange={onDetailsOpenChange}
        expense={expenseToView}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar gasto?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará el gasto{" "}
          <span className="font-semibold text-foreground">
            {expenseToDelete?.id}
          </span>
          .
        </p>
      </ConfirmDialog>
    </>
  );
}
