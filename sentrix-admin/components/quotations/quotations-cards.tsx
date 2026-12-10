"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Pencil, Trash2, Eye, ShoppingCart, MoreVertical } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import type { Quotation } from "@/lib/types";

interface QuotationsCardsProps {
  quotations: Quotation[];
  isLoading: boolean;
  emptyMessage?: string;
  onEdit: (quotation: Quotation) => void;
  onDelete: (quotation: Quotation) => void;
  onView: (quotation: Quotation) => void;
  onConvertToSale: (quotation: Quotation) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canViewDetails?: boolean;
  canToggleStatus?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  activa: "bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800",
  vencida: "bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800",
  convertida: "bg-blue-100 text-blue-700 border border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800",
};

const STATUS_LABELS: Record<string, string> = {
  activa: "Activa",
  vencida: "Vencida",
  convertida: "Convertida",
};

// Función para verificar si todos los productos de la cotización están en la base de datos
const allProductsInDatabase = (quotation: Quotation): boolean => {
  return quotation.items.every(item => item.productId !== null);
};

export function QuotationsCards({
  quotations,
  isLoading,
  emptyMessage = "No se encontraron cotizaciones",
  onEdit,
  onDelete,
  onView,
  onConvertToSale,
  canEdit = true,
  canDelete = true,
  canViewDetails = true,
  canToggleStatus = true,
}: QuotationsCardsProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">Cargando...</p>
      </div>
    );
  }

  if (quotations.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {quotations.map((quotation) => {
        const isConverted = quotation.status === "convertida";
        const canEditQuotation = canEdit && !isConverted;
        const canDeleteQuotation = canDelete && !isConverted && !quotation.convertedToSaleId;
        const canConvertToSale = canToggleStatus && !isConverted && quotation.status === "activa" && allProductsInDatabase(quotation);

        return (
          <Card key={quotation.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-muted-foreground">
                    {formatDate(quotation.date)}
                  </p>
                  <p className="text-lg font-semibold">{quotation.clientName || "-"}</p>
                  <p className="text-sm text-muted-foreground">
                    Vendedor: {quotation.sellerName || "-"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    className={
                      STATUS_COLORS[quotation.status] ||
                      "bg-slate-100 text-slate-700 border border-slate-200"
                    }
                  >
                    {STATUS_LABELS[quotation.status] || quotation.status}
                  </Badge>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Más acciones"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {canViewDetails && (
                        <DropdownMenuItem
                          onClick={() => onView(quotation)}
                          className="text-blue-600 focus:text-blue-700 focus:bg-blue-50 dark:focus:bg-blue-900/20"
                        >
                          <Eye className="h-4 w-4 mr-2 text-blue-600" />
                          Ver detalles
                        </DropdownMenuItem>
                      )}
                      {canEditQuotation && (
                        <DropdownMenuItem
                          onClick={() => onEdit(quotation)}
                          className="text-amber-600 focus:text-amber-700 focus:bg-amber-50 dark:focus:bg-amber-900/20"
                        >
                          <Pencil className="h-4 w-4 mr-2 text-amber-600" />
                          Editar cotización
                        </DropdownMenuItem>
                      )}
                      {canConvertToSale && (
                        <DropdownMenuItem
                          onClick={() => onConvertToSale(quotation)}
                          className="text-green-600 focus:text-green-700 focus:bg-green-50 dark:focus:bg-green-900/20"
                        >
                          <ShoppingCart className="h-4 w-4 mr-2 text-green-600" />
                          Convertir a venta
                        </DropdownMenuItem>
                      )}
                      {!canConvertToSale && canToggleStatus && quotation.status === "activa" && !isConverted && (
                        <DropdownMenuItem
                          disabled
                          className="text-gray-400"
                        >
                          <ShoppingCart className="h-4 w-4 mr-2 text-gray-400" />
                          Convertir a venta (productos manuales)
                        </DropdownMenuItem>
                      )}
                      {canDeleteQuotation && (
                        <DropdownMenuItem
                          onClick={() => onDelete(quotation)}
                          className="text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-900/20"
                        >
                          <Trash2 className="h-4 w-4 mr-2 text-red-600" />
                          Eliminar cotización
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Montos */}
              <div className="grid grid-cols-3 gap-3 pb-3 border-b">
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Subtotal</p>
                  <p className="font-semibold">
                    {formatCurrency(quotation.subtotal)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Descuento</p>
                  <p className="font-semibold text-muted-foreground">
                    {formatCurrency(quotation.discount)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Total</p>
                  <p className="font-bold text-lg">
                    {formatCurrency(quotation.total)}
                  </p>
                </div>
              </div>

              {/* Validez */}
              <div className="text-sm">
                <p className="text-xs text-muted-foreground">Válida hasta</p>
                <p className="font-medium">{formatDate(quotation.validUntil)}</p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
