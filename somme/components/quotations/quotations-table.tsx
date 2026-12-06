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
import { Pencil, Trash2, Eye, FileText, ShoppingCart } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import type { Quotation } from "@/lib/types";

interface QuotationsTableProps {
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
  activa: "bg-emerald-100 text-emerald-700 border border-emerald-200",
  vencida: "bg-amber-100 text-amber-700 border border-amber-200",
  convertida: "bg-blue-100 text-blue-700 border border-blue-200",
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

export function QuotationsTable({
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
}: QuotationsTableProps) {
  return (
    <div className="rounded-lg border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Usuario</TableHead>
            <TableHead className="text-right">Subtotal</TableHead>
            <TableHead className="text-right">Descuento</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead>Válida hasta</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center py-8">
                Cargando...
              </TableCell>
            </TableRow>
          ) : quotations.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={9}
                className="text-center py-8 text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            quotations.map((quotation) => {
              const isConverted = quotation.status === "convertida";
              const canEditQuotation = canEdit && !isConverted;
              const canDeleteQuotation = canDelete && !isConverted && !quotation.convertedToSaleId;
              const canConvertToSale = canToggleStatus && !isConverted && quotation.status === "activa" && allProductsInDatabase(quotation);

              return (
                <TableRow key={quotation.id} className="hover:bg-muted/5">
                  <TableCell>{formatDate(quotation.date)}</TableCell>
                  <TableCell className="font-medium">
                    {quotation.clientName || "-"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {quotation.sellerName || "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(quotation.subtotal)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {formatCurrency(quotation.discount)}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(quotation.total)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDate(quotation.validUntil)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={
                        STATUS_COLORS[quotation.status] ||
                        "bg-slate-100 text-slate-700 border border-slate-200"
                      }
                    >
                      {STATUS_LABELS[quotation.status] || quotation.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {canViewDetails && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-blue-600 hover:bg-blue-50"
                              onClick={() => onView(quotation)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Ver detalles</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {canEditQuotation && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-blue-600 hover:bg-blue-50"
                              onClick={() => onEdit(quotation)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Editar cotización</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {canConvertToSale && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-green-600 hover:bg-green-50"
                              onClick={() => onConvertToSale(quotation)}
                            >
                              <ShoppingCart className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Convertir a venta</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {!canConvertToSale && canToggleStatus && quotation.status === "activa" && !isConverted && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-gray-400 hover:bg-gray-50"
                              disabled
                            >
                              <ShoppingCart className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>No se puede convertir: contiene productos manuales</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {canDeleteQuotation && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => onDelete(quotation)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Eliminar cotización</p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

