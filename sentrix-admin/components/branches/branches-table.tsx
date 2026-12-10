"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Pencil, Trash2, Power, PowerOff } from "lucide-react";
import type { Branch } from "@/lib/types";

interface BranchesTableProps {
  branches: Branch[];
  isLoading: boolean;
  emptyMessage?: string;
  onEdit: (branch: Branch) => void;
  onDelete: (branch: Branch) => void;
  onToggleActive: (branch: Branch, nextActive: boolean) => void;
}

export function BranchesTable({
  branches,
  isLoading,
  emptyMessage = "No se encontraron sucursales",
  onEdit,
  onDelete,
  onToggleActive,
}: BranchesTableProps) {
  return (
    <div className="rounded-lg border bg-card shadow-sm hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Dirección</TableHead>
            <TableHead>Teléfono</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-8">
                Cargando...
              </TableCell>
            </TableRow>
          ) : branches.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="text-center py-8 text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            branches.map((branch) => (
              <TableRow key={branch.id} className="hover:bg-muted/5">
                <TableCell className="font-medium">{branch.name}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {branch.address || "-"}
                </TableCell>
                <TableCell>{branch.phone || "-"}</TableCell>
                <TableCell className="text-muted-foreground">
                  {branch.email || "-"}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={branch.type === 'warehouse' ? "bg-purple-50 text-purple-700 border-purple-200" : "bg-blue-50 text-blue-700 border-blue-200"}>
                    {branch.type === 'warehouse' ? "Depósito" : "Sucursal"}
                  </Badge>
                </TableCell>
                <TableCell>
                  {(() => {
                    const isActive = branch.active;
                    const label = isActive ? "Activa" : "Inactiva";
                    const className = isActive
                      ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-700 border border-slate-200";
                    return <Badge className={className}>{label}</Badge>;
                  })()}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          size="sm"
                          variant="ghost"
                          className={
                            branch.active
                              ? "text-amber-600 hover:bg-amber-50"
                              : "text-emerald-600 hover:bg-emerald-50"
                          }
                          onClick={() => onToggleActive(branch, !branch.active)}
                        >
                          <span className="sr-only">
                            {branch.active
                              ? "Desactivar sucursal"
                              : "Activar sucursal"}
                          </span>
                          {branch.active ? (
                            <PowerOff className="h-4 w-4" />
                          ) : (
                            <Power className="h-4 w-4" />
                          )}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>
                          {branch.active
                            ? "Desactivar sucursal"
                            : "Activar sucursal"}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-blue-600 hover:bg-blue-50"
                          onClick={() => onEdit(branch)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Editar sucursal</p>
                      </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => onDelete(branch)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Eliminar sucursal</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

