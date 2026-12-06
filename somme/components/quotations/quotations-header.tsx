import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface QuotationsHeaderProps {
  onCreateNew: () => void;
  canCreate: boolean;
}

export function QuotationsHeader({ onCreateNew, canCreate }: QuotationsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Cotizaciones</h1>
        <p className="text-muted-foreground">
          Gestiona las cotizaciones de tus clientes
        </p>
      </div>
      {canCreate && (
        <Button onClick={onCreateNew} className="rounded-full w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Nueva Cotización
        </Button>
      )}
    </div>
  );
}
