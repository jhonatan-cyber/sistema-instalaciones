import { ProductFormDialog } from "@/components/inventory/product-form";
import { ProductDetailDialog } from "@/components/inventory/product-detail-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Trash2, AlertTriangle, CheckCircle2, Building2, Globe } from "lucide-react";
import type { Product, Branch } from "@/lib/types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface InventoryDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedProduct: Product | null;
  categoryId?: string | null;
  onFormSuccess: (product?: Product) => void;
  detailDialogOpen: boolean;
  onDetailDialogOpenChange: (open: boolean) => void;
  detailProduct: Product | null;
  onEditFromDetail?: (product: Product) => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  productToDelete: Product | null;
  toggleDialogOpen: boolean;
  onToggleDialogOpenChange: (open: boolean) => void;
  onToggleConfirm: () => void;
  isToggling: boolean;
  nextActive: boolean;
  productToToggle: Product | null;
  branchToToggle: string | null;
  onBranchToToggleChange: (branchId: string | null) => void;
  branches: Branch[];
}

export function InventoryDialogs({
  formOpen,
  onFormOpenChange,
  selectedProduct,
  categoryId,
  onFormSuccess,
  detailDialogOpen,
  onDetailDialogOpenChange,
  detailProduct,
  onEditFromDetail,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  productToDelete,
  toggleDialogOpen,
  onToggleDialogOpenChange,
  onToggleConfirm,
  isToggling,
  nextActive,
  productToToggle,
  branchToToggle,
  onBranchToToggleChange,
  branches,
}: InventoryDialogsProps) {
  return (
    <>
      <ProductFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        product={selectedProduct}
        categoryId={categoryId ?? null}
        onSuccess={(product) => onFormSuccess(product)}
      />

      <ProductDetailDialog
        open={detailDialogOpen}
        onOpenChange={onDetailDialogOpenChange}
        product={detailProduct}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        onConfirm={onDeleteConfirm}
        title="¿Eliminar producto?"
        description="Confirmación de eliminación"
        icon={<Trash2 className="h-5 w-5" />}
        variant="danger"
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
      >
        <p>
          Esta acción no se puede deshacer. Se eliminará el producto{" "}
          <span className="font-semibold text-foreground">
            {productToDelete?.name}
          </span>
          .
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={toggleDialogOpen}
        onOpenChange={onToggleDialogOpenChange}
        onConfirm={onToggleConfirm}
        isLoading={isToggling}
        title={nextActive ? "¿Activar producto?" : "¿Desactivar producto?"}
        description={nextActive ? "Confirmación de activación" : "Confirmación de desactivación"}
        icon={nextActive ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
        variant={nextActive ? "success" : "warning"}
        confirmLabel={isToggling ? (nextActive ? "Activando..." : "Desactivando...") : (nextActive ? "Activar" : "Desactivar")}
        cancelLabel="Cancelar"
      >
        <div className="space-y-4 pt-2">
          {nextActive ? (
            <p className="text-sm text-muted-foreground">
              Se activará el producto{" "}
              <span className="font-semibold text-foreground">
                {productToToggle?.name}
              </span>
              . Selecciona el alcance:
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Se desactivará el producto{" "}
              <span className="font-semibold text-foreground">
                {productToToggle?.name}
              </span>
              . Selecciona el alcance:
            </p>
          )}

          <RadioGroup
            value={branchToToggle === null ? "all" : "branch"}
            onValueChange={(val) => {
              if (val === "all") {
                onBranchToToggleChange(null);
              } else {
                const eligible = branches.filter(b => {
                  const bp = productToToggle?.branchProducts?.find(p => p.branchId === b.id);
                  return !bp || bp.active !== nextActive;
                });
                onBranchToToggleChange(eligible[0]?.id || branches[0]?.id);
              }
            }}
            className="flex flex-col gap-3"
          >
            <div className="flex items-center space-x-3 space-y-0 rounded-md border p-3 transition-colors hover:bg-muted/50">
              <RadioGroupItem value="all" id="all" />
              <Label htmlFor="all" className="flex flex-1 items-center gap-2 cursor-pointer font-medium">
                <Globe className="h-4 w-4 text-blue-500" />
                <span>Toda la empresa (Global)</span>
              </Label>
            </div>

            <div className={`flex flex-col gap-3 rounded-md border p-3 transition-colors ${branchToToggle !== null ? "bg-muted/30 border-primary/30" : "hover:bg-muted/50"}`}>
              <div className="flex items-center space-x-3 space-y-0">
                <RadioGroupItem value="branch" id="branch" />
                <Label htmlFor="branch" className="flex flex-1 items-center gap-2 cursor-pointer font-medium">
                  <Building2 className="h-4 w-4 text-emerald-500" />
                  <span>Sucursal específica</span>
                </Label>
              </div>

              {branchToToggle !== null && (
                <div className="pl-7 pt-1">
                  <Select
                    value={branchToToggle}
                    onValueChange={onBranchToToggleChange}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Seleccionar sucursal" />
                    </SelectTrigger>
                    <SelectContent>
                      {(() => {
                        const eligibleBranches = branches.filter(branch => {
                          const bp = productToToggle?.branchProducts?.find(p => p.branchId === branch.id);
                          // Si no hay registro en la sucursal, es elegible (se creará con el estado deseado)
                          // Si hay registro, solo es elegible si el estado actual es diferente al deseado
                          return !bp || bp.active !== nextActive;
                        });

                        if (eligibleBranches.length === 0) {
                          return (
                            <div className="p-3 text-xs text-center text-muted-foreground italic">
                              Este producto ya se encuentra {nextActive ? "activado" : "desactivado"} en todas las sucursales disponibles.
                            </div>
                          );
                        }

                        return eligibleBranches.map((branch) => (
                          <SelectItem key={branch.id} value={branch.id}>
                            {branch.name}
                          </SelectItem>
                        ));
                      })()}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </RadioGroup>
        </div>
      </ConfirmDialog>
    </>
  );
}
