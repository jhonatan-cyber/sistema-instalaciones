import { CategoryFormDialog } from "@/components/categories/category-form-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Trash2, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Category } from "@/lib/types";

interface CategoriesDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedCategory: Category | null;
  categories?: Category[];
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  categoryToDelete: Category | null;
  toggleDialogOpen: boolean;
  onToggleDialogOpenChange: (open: boolean) => void;
  onToggleConfirm: () => void;
  isToggling: boolean;
  nextActive: boolean;
  categoryToToggle: Category | null;
}

export function CategoriesDialogs({
  formOpen,
  onFormOpenChange,
  selectedCategory,
  categories = [],
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  categoryToDelete,
  toggleDialogOpen,
  onToggleDialogOpenChange,
  onToggleConfirm,
  isToggling,
  nextActive,
  categoryToToggle,
}: CategoriesDialogsProps) {
  return (
    <>
      <CategoryFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        category={selectedCategory}
        categories={categories}
        onSuccess={onFormSuccess}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar categoría?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará la categoría{" "}
          <span className="font-semibold text-foreground">
            {categoryToDelete?.name}
          </span>
          .
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={toggleDialogOpen}
        onOpenChange={onToggleDialogOpenChange}
        onConfirm={onToggleConfirm}
        isLoading={isToggling}
        title={nextActive ? "¿Activar categoría?" : "¿Desactivar categoría?"}
        description={nextActive ? "Confirmación de activación" : "Confirmación de desactivación"}
        icon={nextActive ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
        variant={nextActive ? "success" : "warning"}
        confirmLabel={isToggling ? (nextActive ? "Activando..." : "Desactivando...") : (nextActive ? "Activar" : "Desactivar")}
        cancelLabel="Cancelar"
      >
        {nextActive ? (
          <p>
            Se activará la categoría{" "}
            <span className="font-semibold text-foreground">
              {categoryToToggle?.name}
            </span>
            .
          </p>
        ) : (
          <p>
            Se desactivará la categoría{" "}
            <span className="font-semibold text-foreground">
              {categoryToToggle?.name}
            </span>
            . Podrás volver a activarla más adelante.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
