"use client";

import { Button } from "@/components/ui/button";
import { Plus, Download } from "lucide-react";

interface WithdrawalsHeaderProps {
  onNew: () => void;
  onExport: () => void;
}

export function WithdrawalsHeader({ onNew, onExport }: WithdrawalsHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Retiros de Productos
        </h1>
        <p className="text-muted-foreground">
          Gestione y registre la salida de productos del inventario.
        </p>
      </div>
      <div className="flex items-center gap-2 w-full md:w-auto md:justify-end">
        <Button variant="outline" onClick={onExport} className="flex-1 md:flex-none rounded-full">
          <Download className="mr-2 h-4 w-4" /> Exportar PDF
        </Button>
        <Button onClick={onNew} className="flex-1 md:flex-none rounded-full">
          <Plus className="mr-2 h-4 w-4" /> Nuevo Retiro
        </Button>
      </div>
    </div>
  );
}
