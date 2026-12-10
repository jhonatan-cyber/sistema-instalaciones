import { Button } from "@/components/ui/button";
import { Plus, AlertCircle, Download, LoaderCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface SalesHeaderProps {
  onCreateNew: () => void;
  canCreate: boolean;
  cashStatusOpen?: boolean;
  onExport: () => void;
  isExporting?: boolean;
}

export function SalesHeader({ onCreateNew, canCreate, cashStatusOpen, onExport, isExporting = false }: SalesHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div className="flex-1">
        <h1 className="text-3xl font-bold tracking-tight">Ventas</h1>
        <p className="text-muted-foreground">
          Gestiona las ventas a clientes
        </p>
        
        {/* Alerta cuando la caja está cerrada - integrada en el espacio del título */}
        {!cashStatusOpen && (
          <div className="mt-3">
            <Alert className="border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/50 dark:border-amber-500/20">
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertDescription className="text-amber-800 dark:text-amber-200">
                <strong className="text-amber-900 dark:text-amber-100">La caja está cerrada.</strong> Debes abrir la caja para crear ventas. 
                Ve al módulo de <strong className="text-amber-900 dark:text-amber-100">Caja</strong> para abrirla.
              </AlertDescription>
            </Alert>
          </div>
        )}
      </div>
      
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <Button
          type="button"
          variant="outline"
          onClick={onExport}
          disabled={isExporting}
          className="min-h-11 rounded-full flex-1 sm:flex-none"
        >
          {isExporting ? (
            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {isExporting ? "Exportando…" : "Exportar completadas"}
        </Button>
        {/* Botón crear */}
        {canCreate && (
          <Button onClick={onCreateNew} className="rounded-full flex-1 sm:flex-none">
            <Plus className="mr-2 h-4 w-4" />
            Nueva Venta
          </Button>
        )}
      </div>
    </div>
  );
}
