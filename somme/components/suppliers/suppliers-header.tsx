import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface SuppliersHeaderProps {
  onCreateNew: () => void;
  canCreate: boolean;
}

export function SuppliersHeader({ onCreateNew, canCreate }: SuppliersHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Proveedores</h1>
        <p className="text-muted-foreground">
          Gestiona la información de tus proveedores
        </p>
      </div>
      {canCreate && (
        <Button onClick={onCreateNew} className="rounded-full w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Proveedor
        </Button>
      )}
    </div>
  );
}
