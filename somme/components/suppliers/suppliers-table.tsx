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
import { Pencil, Trash2, Power, PowerOff, Eye } from "lucide-react";
import { formatCurrency } from "@/lib/format-utils";
import type { Supplier } from "@/lib/types";

interface SuppliersTableProps {
  suppliers: Supplier[];
  isLoading: boolean;
  emptyMessage?: string;
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  onToggleActive: (supplier: Supplier, nextActive: boolean) => void;
  onViewDetails: (supplier: Supplier) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canToggleStatus?: boolean;
  canViewDetails?: boolean;
}

export function SuppliersTable({
  suppliers,
  isLoading,
  emptyMessage = "No se encontraron proveedores",
  onEdit,
  onDelete,
  onToggleActive,
  onViewDetails,
  canEdit = true,
  canDelete = true,
  canToggleStatus = true,
  canViewDetails = true,
}: SuppliersTableProps) {
  return (
    <div className="rounded-lg border hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nombre</TableHead>
            <TableHead>Empresa</TableHead>
            <TableHead>Teléfono</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Dirección</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Total Compras</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8">
                Cargando...
              </TableCell>
            </TableRow>
          ) : suppliers.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            suppliers.map((supplier) => (
              <TableRow key={supplier.id}>
                <TableCell className="font-medium">{supplier.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {supplier.company || "-"}
                </TableCell>
                <TableCell>{supplier.phone}</TableCell>
                <TableCell className="text-muted-foreground">
                  {supplier.email || "-"}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {supplier.address || "-"}
                </TableCell>
                <TableCell>
                  {(() => {
                    const isActive = supplier.active;
                    const label = isActive ? "Activo" : "Inactivo";
                    const className = isActive
                      ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-700 border border-slate-200";
                    return (
                      <Badge className={`${className} px-2 py-0.5 text-xs`}>
                        {label}
                      </Badge>
                    );
                  })()}
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {formatCurrency(supplier.totalPurchases)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    {canViewDetails && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="text-purple-600 hover:bg-purple-50"
                            onClick={() => onViewDetails(supplier)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Ver detalles</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                    {canToggleStatus && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="ghost"
                            className={
                              supplier.active
                                ? "text-amber-600 hover:bg-amber-50"
                                : "text-emerald-600 hover:bg-emerald-50"
                            }
                            onClick={() => onToggleActive(supplier, !supplier.active)}
                          >
                            <span className="sr-only">
                              {supplier.active
                                ? "Desactivar proveedor"
                                : "Activar proveedor"}
                            </span>
                            {supplier.active ? (
                              <PowerOff className="h-4 w-4" />
                            ) : (
                              <Power className="h-4 w-4" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>
                            {supplier.active
                              ? "Desactivar proveedor"
                              : "Activar proveedor"}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                    {canEdit && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                            onClick={() => onEdit(supplier)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Editar proveedor</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                    {canDelete && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => onDelete(supplier)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Eliminar proveedor</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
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

