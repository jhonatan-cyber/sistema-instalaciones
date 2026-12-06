"use client";

import { Package, ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";

interface VehicleProductsHeaderProps {
  vehicleName?: string;
  onBack?: () => void;
  onAdd?: () => void;
}

export function VehicleProductsHeader({
  vehicleName,
  onBack,
  onAdd,
}: VehicleProductsHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <PageHeader
        title={
          vehicleName
            ? `Productos en ${vehicleName}`
            : "Inventario por Vehículo"
        }
        description={
          vehicleName
            ? "Gestiona el stock asignado a este vehículo"
            : "Selecciona un vehículo para gestionar su inventario"
        }
      />
      {vehicleName && (
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {onBack && (
            <Button variant="outline" onClick={onBack} className="rounded-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Atrás
            </Button>
          )}
          <Button onClick={onAdd} className="rounded-full flex-1 sm:flex-none">
            Asignar Producto
          </Button>
        </div>
      )}
    </div>
  );
}
