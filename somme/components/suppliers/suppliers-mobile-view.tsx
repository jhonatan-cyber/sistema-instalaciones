"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Pencil,
  Trash2,
  Power,
  PowerOff,
  MoreVertical,
  Building2,
  Phone,
  Mail,
  MapPin,
  Eye,
} from "lucide-react";
import type { Supplier } from "@/lib/types";
import { formatCurrency } from "@/lib/format-utils";

interface SuppliersMobileViewProps {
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

export function SuppliersMobileView({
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
}: SuppliersMobileViewProps) {
  const highlightText = (text: string, search: string) => {
    if (!search) return text;
    const parts = text.split(new RegExp(`(${search})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === search.toLowerCase() ? (
        <mark key={i} className="bg-yellow-200 rounded px-0.5">
          {part}
        </mark>
      ) : (
        part
      ),
    );
  };

  return (
    <div className="md:hidden space-y-3">
      {isLoading ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Cargando proveedores...</p>
          </CardContent>
        </Card>
      ) : suppliers.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">{emptyMessage}</p>
          </CardContent>
        </Card>
      ) : (
        suppliers.map((supplier) => (
          <Card
            key={supplier.id}
            className="border-2 hover:shadow-md transition-shadow"
          >
            <CardContent className="p-3">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-sm truncate">
                      {supplier.name}
                    </h3>
                    <Badge
                      variant={supplier.active ? "default" : "secondary"}
                      className={`h-5 px-1.5 text-[10px] font-normal ${
                        supplier.active
                          ? "bg-emerald-500 hover:bg-emerald-600"
                          : "bg-slate-500 hover:bg-slate-600"
                      }`}
                    >
                      {supplier.active ? "Activo" : "Inactivo"}
                    </Badge>
                  </div>
                  {supplier.company && (
                    <div className="flex items-center gap-1 mt-0.5 text-xs text-muted-foreground truncate">
                      <Building2 className="h-3 w-3 inline" />
                      {supplier.company}
                    </div>
                  )}
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 -mt-1 -mr-1 text-muted-foreground hover:text-foreground"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {canViewDetails && (
                      <DropdownMenuItem
                        onClick={() => onViewDetails(supplier)}
                        className="text-purple-600 focus:text-purple-700 focus:bg-purple-50 dark:focus:bg-purple-900/20"
                      >
                        <Eye className="h-4 w-4 mr-2 text-purple-600" />
                        Ver detalles
                      </DropdownMenuItem>
                    )}
                    {canEdit && (
                      <DropdownMenuItem
                        onClick={() => onEdit(supplier)}
                        className="text-blue-600 focus:text-blue-700 focus:bg-blue-50 dark:focus:bg-blue-900/20"
                      >
                        <Pencil className="h-4 w-4 mr-2 text-blue-600" />
                        Editar
                      </DropdownMenuItem>
                    )}
                    {canToggleStatus && (
                      <DropdownMenuItem
                        onClick={() =>
                          onToggleActive(supplier, !supplier.active)
                        }
                        className={
                          supplier.active
                            ? "text-amber-600 focus:text-amber-700 focus:bg-amber-50 dark:focus:bg-amber-900/20"
                            : "text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50 dark:focus:bg-emerald-900/20"
                        }
                      >
                        {supplier.active ? (
                          <>
                            <PowerOff className="h-4 w-4 mr-2 text-amber-600" />
                            Desactivar
                          </>
                        ) : (
                          <>
                            <Power className="h-4 w-4 mr-2 text-emerald-600" />
                            Activar
                          </>
                        )}
                      </DropdownMenuItem>
                    )}
                    {canDelete && (
                      <DropdownMenuItem
                        onClick={() => onDelete(supplier)}
                        className="text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-900/20"
                      >
                        <Trash2 className="h-4 w-4 mr-2 text-red-600" />
                        Eliminar
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="grid grid-cols-2 gap-x-2 gap-y-1 mb-2 text-xs text-muted-foreground">
                {supplier.phone && (
                  <div className="flex items-center gap-1.5 truncate">
                    <Phone className="h-3 w-3 flex-shrink-0" />
                    <span>{supplier.phone}</span>
                  </div>
                )}
                {supplier.email && (
                  <div className="flex items-center gap-1.5 truncate">
                    <Mail className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">{supplier.email}</span>
                  </div>
                )}
                {supplier.address && (
                  <div className="col-span-2 flex items-center gap-1.5 truncate">
                    <MapPin className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">{supplier.address}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-xs text-muted-foreground font-medium">
                  Compras
                </span>
                <span className="text-sm font-bold text-blue-600">
                  {formatCurrency(supplier.totalPurchases)}
                </span>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
