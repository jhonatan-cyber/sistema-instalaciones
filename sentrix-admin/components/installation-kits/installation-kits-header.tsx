import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";

interface InstallationKitsHeaderProps {
  onCreateKit: () => void;
}

export function InstallationKitsHeader({ onCreateKit }: InstallationKitsHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-3xl font-bold">Kits de Instalación</h1>
        <p className="text-muted-foreground">
          Gestiona los kits de instalación disponibles para venta
        </p>
      </div>
      <Button className="gap-2 rounded-full" onClick={onCreateKit}>
        <Package className="h-4 w-4" />
        Nuevo Kit
      </Button>
    </div>
  );
}
