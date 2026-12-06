"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { User } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { Loader2, Calculator } from "lucide-react";
import { toast } from "sonner";

interface PayrollGeneratorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function PayrollGeneratorDialog({
  open,
  onOpenChange,
  onSuccess,
}: PayrollGeneratorDialogProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(true);
  const [periodStart, setPeriodStart] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split("T")[0]
  );
  const [periodEnd, setPeriodEnd] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    async function fetchUsers() {
      try {
        const data = await apiFetchJson<User[]>("/api/users");
        setUsers(data);
      } catch (error) {
        }
    }
    if (open) {
      fetchUsers();
    }
  }, [open]);

  const toggleUser = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    if (!periodStart || !periodEnd) {
      toast.error("Debes seleccionar un periodo válido");
      return;
    }

    if (!selectAll && selected.length === 0) {
      toast.error("Selecciona al menos un empleado");
      return;
    }

    setIsLoading(true);
    try {
      await apiFetchJson("/api/payrolls/generate", {
        method: "POST",
        body: JSON.stringify({
          periodStart,
          periodEnd,
          userIds: selectAll ? undefined : selected,
        }),
      });
      toast.success("Planillas generadas correctamente");
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast.error("No se pudieron generar las planillas", {
        description: (error as Error).message || "Intenta nuevamente",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:w-full max-w-3xl max-h-[90vh] overflow-hidden p-0">
        <DialogHeader className="px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-muted rounded-lg">
              <Calculator className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">Generar planillas en lote</DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Selecciona un periodo y los empleados para generar sus planillas automáticamente.
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="modal-body-scroll overflow-y-auto max-h-[calc(90vh-200px)] px-6 py-4">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Inicio del periodo
                </label>
                <Input
                  type="date"
                  className="rounded-full"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">
                  Fin del periodo
                </label>
                <Input
                  type="date"
                  className="rounded-full"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm">Empleados</p>
                  <p className="text-xs text-muted-foreground">
                    {selectAll ? "Se incluirán todos los empleados activos" : "Selecciona manualmente"}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Checkbox
                    id="selectAll"
                    checked={selectAll}
                    onCheckedChange={(checked) => {
                      setSelectAll(Boolean(checked));
                      if (checked) setSelected([]);
                    }}
                  />
                  <label htmlFor="selectAll" className="cursor-pointer">
                    Todos
                  </label>
                </div>
              </div>

              {!selectAll && (
                <ScrollArea className="h-48 rounded-lg border p-3">
                  <div className="space-y-2">
                    {users.map((user) => (
                      <div key={user.id} className="flex items-center gap-2">
                        <Checkbox
                          id={`user-${user.id}`}
                          checked={selected.includes(user.id)}
                          onCheckedChange={() => toggleUser(user.id)}
                        />
                        <label htmlFor={`user-${user.id}`} className="text-sm">
                          {user.firstName} {user.lastName}
                        </label>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-4 border-t px-6 pb-4 bg-muted/30">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first"
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleGenerate}
            disabled={isLoading}
            className="min-w-[120px] bg-green-600 hover:bg-green-700 rounded-full w-full sm:w-auto"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generando...
              </>
            ) : (
              <>
                <Calculator className="mr-2 h-4 w-4" />
                Generar
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

