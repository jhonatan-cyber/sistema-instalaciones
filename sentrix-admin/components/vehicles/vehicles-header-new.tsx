import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface VehiclesHeaderProps {
  onCreateNew: () => void;
  canCreate: boolean;
}

export function VehiclesHeaderNew({ onCreateNew, canCreate }: VehiclesHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Vehículos</h1>
        <p className="text-muted-foreground">
          Gestiona los vehículos de la empresa
        </p>
      </div>
      {canCreate && (
        <Button onClick={onCreateNew} className="rounded-full w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Vehículo
        </Button>
      )}
    </div>
  );
}
