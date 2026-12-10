import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface BranchesHeaderProps {
  onCreateNew: () => void;
  canCreate: boolean;
}

export function BranchesHeader({ onCreateNew, canCreate }: BranchesHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Sucursales</h1>
        <p className="text-muted-foreground">
          Gestiona la información de tus sucursales
        </p>
      </div>
      {canCreate && (
        <Button onClick={onCreateNew} className="rounded-full w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Nueva Sucursal
        </Button>
      )}
    </div>
  );
}
