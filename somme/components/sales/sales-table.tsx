"use client";

import { Sale } from "@/lib/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Eye,
  Edit,
  FileText,
  XCircle,
} from "lucide-react";
import { formatCurrency, formatDate, formatTime } from "@/lib/format-utils";
import { Badge } from "@/components/ui/badge";

interface SalesTableProps {
  sales: Sale[];
  isLoading: boolean;
  emptyMessage?: string;
  onEdit: (sale: Sale) => void;
  onView: (sale: Sale) => void;
  onDelete: (sale: Sale) => void;
  onCancel: (sale: Sale) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canViewDetails?: boolean;
  canToggleStatus?: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  completed:
    "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  completada:
    "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  pendiente:
    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  cancelada: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
};

const STATUS_LABELS: Record<string, string> = {
  completed: "Completada",
  completada: "Completada",
  pendiente: "Pendiente",
  cancelada: "Cancelada",
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  efectivo: "Efectivo",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  qr: "QR",
  credito: "Crédito",
  cheque: "Cheque",
  mixto: "Mixto",
};

export function SalesTable({
  sales,
  isLoading,
  emptyMessage = "No hay ventas registradas",
  onEdit,
  onView,
  onDelete,
  onCancel,
  canEdit = true,
  canDelete = true,
  canViewDetails = true,
  canToggleStatus = true,
}: SalesTableProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead className="font-semibold">Fecha</TableHead>
              <TableHead className="font-semibold">Cliente</TableHead>
              <TableHead className="font-semibold">Sucursal</TableHead>
              <TableHead className="font-semibold text-right">
                Subtotal
              </TableHead>
              <TableHead className="font-semibold text-right">
                IVA
              </TableHead>
              <TableHead className="font-semibold text-right">
                Descuento
              </TableHead>
              <TableHead className="font-semibold text-right">Total</TableHead>
              <TableHead className="font-semibold">
                Método <br /> Pago
              </TableHead>
              <TableHead className="font-semibold">Estado</TableHead>
              <TableHead className="font-semibold text-center">
                Acciones
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="h-32 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                    <span className="text-muted-foreground">
                      Cargando ventas…
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ) : sales.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="h-32 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <FileText className="h-10 w-10 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      {emptyMessage}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              sales.map((sale) => {
                const canEditSale = sale.status !== "cancelada";
                const canDeleteSale = sale.status !== "completada";
                const paymentBreakdown =
                  sale.payments && sale.payments.length > 0
                    ? sale.payments
                    : [
                        {
                          method: sale.paymentMethod,
                          amount: Number(sale.total),
                        },
                      ];
                const paymentLabel =
                  paymentBreakdown.length > 1
                    ? "Mixto"
                    : PAYMENT_METHOD_LABELS[paymentBreakdown[0].method] ||
                      paymentBreakdown[0].method;

                return (
                  <TableRow key={sale.id} className="hover:bg-muted/5">
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{formatDate(sale.date)}</span>
                        <span className="text-xs text-muted-foreground">{formatTime(sale.date)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {sale.client
                            ? `${sale.client.firstName} ${sale.client.lastName}`
                            : sale.clientName || "N/A"}
                        </span>
                        {sale.client?.phone && (
                          <span className="text-xs text-muted-foreground">
                            {sale.client.phone}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {sale.branchName || "Sin sucursal"}
                        </span>
                        {sale.branch?.address && (
                          <span className="text-xs text-muted-foreground">
                            {sale.branch.address}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(sale.subtotal || 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="text-blue-600 font-medium">
                        {formatCurrency(sale.tax)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {sale.discount > 0 ? (
                        <span className="text-red-600 font-medium">
                          -{formatCurrency(sale.discount)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">0</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(sale.total)}
                    </TableCell>
                    <TableCell>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge
                            variant="outline"
                            className="font-normal cursor-help"
                            tabIndex={0}
                          >
                            {paymentLabel}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                          <div className="space-y-1 text-xs">
                            {paymentBreakdown.map((payment, index) => (
                              <div
                                key={`${payment.method}-${index}`}
                                className="flex justify-between gap-4"
                              >
                                <span>
                                  {PAYMENT_METHOD_LABELS[payment.method] ||
                                    payment.method}
                                </span>
                                <span className="font-semibold">
                                  {formatCurrency(payment.amount)}
                                </span>
                              </div>
                            ))}
                            {paymentBreakdown.length > 1 && (
                              <div className="border-t pt-1 flex justify-between gap-4 font-semibold">
                                <span>Total</span>
                                <span>{formatCurrency(sale.total)}</span>
                              </div>
                            )}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={STATUS_COLORS[sale.status] || ""}
                        variant="secondary"
                      >
                        {STATUS_LABELS[sale.status] || sale.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        {canEditSale && sale.status !== "cancelada" && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-amber-600 hover:bg-amber-50"
                                aria-label="Editar venta"
                                onClick={() => onEdit(sale)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Editar venta</p>
                            </TooltipContent>
                          </Tooltip>
                        )}
                        {canViewDetails && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-blue-600 hover:bg-blue-50"
                                aria-label="Ver detalles"
                                onClick={() => onView(sale)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Ver detalles</p>
                            </TooltipContent>
                          </Tooltip>
                        )}
                        {canToggleStatus && sale.status !== "cancelada" && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-red-600 hover:bg-red-50"
                                aria-label="Anular venta"
                                onClick={() => onCancel(sale)}
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Anular venta</p>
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
    </div>
  );
}
