"use client";

import { Eye, Pencil, Trash2, PackageCheck, Banknote } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatCurrency, formatDate } from "@/lib/format-utils";
import type { Purchase } from "@/lib/types";

interface PurchasesTableProps {
  purchases: Purchase[];
  isLoading: boolean;
  search: string;
  onEdit: (purchase: Purchase) => void;
  onDelete: (purchase: Purchase) => void;
  onView: (purchase: Purchase) => void;
  onReceive?: (purchase: Purchase) => void;
  onPay?: (purchase: Purchase) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canViewDetails?: boolean;
  canToggleStatus?: boolean;
}

export function PurchasesTable({
  purchases,
  isLoading,
  search,
  onEdit,
  onDelete,
  onView,
  onReceive,
  onPay,
  canEdit = true,
  canDelete = true,
  canViewDetails = true,
}: PurchasesTableProps) {
  const highlightText = (text: string) => {
    if (!search) return text;

    const parts = text.split(new RegExp(`(${search})`, "gi"));
    return parts.map((part, index) =>
      part.toLowerCase() === search.toLowerCase() ? (
        <mark key={index} className="rounded bg-yellow-200 px-0.5">
          {part}
        </mark>
      ) : (
        part
      ),
    );
  };

  const getStatusBadge = (status: string) => {
    const normalized = status === "pendiente" ? "borrador" : status === "cancelada" ? "anulada" : status
    switch (normalized) {
      case "recibida":
        return <Badge className="bg-green-500 hover:bg-green-600">Recibida</Badge>;
      case "parcial":
        return (
          <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
            Parcial
          </Badge>
        );
      case "borrador":
        return (
          <Badge variant="outline" className="border-orange-500 text-orange-500">
            Borrador
          </Badge>
        );
      case "pagada":
        return <Badge className="bg-emerald-500 hover:bg-emerald-600">Pagada</Badge>;
      case "anulada":
        return <Badge variant="destructive">Anulada</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getProductNames = (purchase: Purchase) => {
    const names = purchase.items
      ?.map((item) => item.product?.name)
      .filter(Boolean) as string[] | undefined;

    if (!names || names.length === 0) return "N/A";
    if (names.length === 1) return names[0];
    return `${names[0]} +${names.length - 1}`;
  };

  const getProductModels = (purchase: Purchase) => {
    const models = purchase.items
      ?.map((item) => item.product?.model)
      .filter(Boolean) as string[] | undefined;

    if (!models || models.length === 0) return "-";
    if (models.length === 1) return models[0];
    return `${models[0]} +${models.length - 1}`;
  };

  return (
    <>
      <div className="hidden rounded-lg border bg-card shadow-sm md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Modelo</TableHead>
              <TableHead>Sucursal</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="py-8 text-center">
                  Cargando...
                </TableCell>
              </TableRow>
            ) : purchases.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                  {search
                    ? "No se encontraron compras que coincidan con tu búsqueda"
                    : "No hay compras registradas"}
                </TableCell>
              </TableRow>
            ) : (
              purchases.map((purchase) => (
                <TableRow key={purchase.id} className="hover:bg-muted/5">
                  <TableCell className="font-mono text-xs">
                    {highlightText(purchase.id.slice(0, 8))}
                  </TableCell>
                  <TableCell>
                    {formatDate(purchase.date)}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">
                      {highlightText(purchase.supplier?.name || "Desconocido")}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[220px] truncate font-medium">
                      {highlightText(getProductNames(purchase))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-[180px] truncate text-muted-foreground">
                      {highlightText(getProductModels(purchase))}
                    </div>
                  </TableCell>
                  <TableCell>{purchase.branch?.name || "N/A"}</TableCell>
                  <TableCell>{getStatusBadge(purchase.status)}</TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(purchase.total)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {canViewDetails && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="text-purple-600 hover:bg-purple-50"
                              aria-label="Ver detalles"
                              onClick={() => onView(purchase)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Ver detalles</p>
                          </TooltipContent>
                        </Tooltip>
                      )}

                      {canEdit && (purchase.status === "pendiente" || purchase.status === "borrador") && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="text-blue-600 hover:bg-blue-50"
                              aria-label="Editar compra"
                              onClick={() => onEdit(purchase)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Editar compra</p>
                          </TooltipContent>
                        </Tooltip>
                      )}

                      {canDelete && (purchase.status === "pendiente" || purchase.status === "borrador" || purchase.status === "anulada") && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          aria-label="Eliminar compra"
                          title="Eliminar compra"
                          onClick={() => onDelete(purchase)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}

                      {canEdit && onReceive && (purchase.status === "borrador" || purchase.status === "pendiente" || purchase.status === "parcial") && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-green-600 hover:bg-green-50"
                          aria-label="Recibir compra"
                          title="Recibir compra"
                          onClick={() => onReceive(purchase)}
                        >
                          <PackageCheck className="h-4 w-4" />
                        </Button>
                      )}
                      {canEdit && onPay && purchase.status === "recibida" && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button type="button" size="sm" variant="ghost" className="text-emerald-700 hover:bg-emerald-50" aria-label="Registrar pago" onClick={() => onPay(purchase)}>
                              <Banknote className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent><p>Registrar pago</p></TooltipContent>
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

      <div className="space-y-3 md:hidden">
        {isLoading ? (
          <div className="py-8 text-center">Cargando...</div>
        ) : purchases.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            {search
              ? "No se encontraron compras que coincidan con tu búsqueda"
              : "No hay compras registradas"}
          </div>
        ) : (
          purchases.map((purchase) => (
            <div key={purchase.id} className="rounded-lg border bg-card p-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs text-muted-foreground">
                      Código: {highlightText(purchase.id.slice(0, 8))}
                    </div>
                    <div className="text-sm font-medium">
                      {highlightText(purchase.supplier?.name || "Desconocido")}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-semibold">
                      {formatCurrency(purchase.total)}
                    </div>
                    {getStatusBadge(purchase.status)}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t pt-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">Fecha:</span>
                    <div className="font-medium">
                      {formatDate(purchase.date)}
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Sucursal:</span>
                    <div className="font-medium">{purchase.branch?.name || "N/A"}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Nombre:</span>
                    <div className="font-medium">{getProductNames(purchase)}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Modelo:</span>
                    <div className="font-medium">{getProductModels(purchase)}</div>
                  </div>
                </div>

                <div className="flex gap-2 border-t pt-2">
                  {canViewDetails && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-purple-200 text-purple-600 hover:bg-purple-50"
                      onClick={() => onView(purchase)}
                    >
                      <Eye className="mr-1 h-4 w-4" />
                      Ver
                    </Button>
                  )}
                  {canEdit && (purchase.status === "pendiente" || purchase.status === "borrador") && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-blue-200 text-blue-600 hover:bg-blue-50"
                      onClick={() => onEdit(purchase)}
                    >
                      <Pencil className="mr-1 h-4 w-4" />
                      Editar
                    </Button>
                  )}
                  {canEdit && onReceive && (purchase.status === "borrador" || purchase.status === "pendiente" || purchase.status === "parcial") && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-green-200 text-green-600 hover:bg-green-50"
                      onClick={() => onReceive(purchase)}
                    >
                      <PackageCheck className="mr-1 h-4 w-4" />
                      Recibir
                    </Button>
                  )}
                  {canEdit && onPay && purchase.status === "recibida" && (
                    <Button size="sm" variant="outline" className="flex-1 border-emerald-200 text-emerald-700" onClick={() => onPay(purchase)}>
                      <Banknote className="mr-1 h-4 w-4" />
                      Pagar
                    </Button>
                  )}
                  {canDelete && (purchase.status === "pendiente" || purchase.status === "borrador" || purchase.status === "anulada") && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-red-200 text-red-600 hover:bg-red-50"
                      onClick={() => onDelete(purchase)}
                    >
                      <Trash2 className="mr-1 h-4 w-4" />
                      Eliminar
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
