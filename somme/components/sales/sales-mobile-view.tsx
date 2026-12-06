"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ComponentProps } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Eye,
  Pencil,
  MoreVertical,
  User,
  Calendar,
  CreditCard,
  DollarSign,
  TrendingUp,
  Clock,
  ShoppingCart,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { formatCurrency, formatDate, formatTime } from "@/lib/format-utils";
import type { Sale } from "@/lib/types";

interface SalesMobileViewProps {
  sales: Sale[];
  isLoading: boolean;
  emptyMessage?: string;
  onEdit: (sale: Sale) => void;
  onDelete: (sale: Sale) => void;
  onView: (sale: Sale) => void;
  onCancel: (sale: Sale) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canViewDetails?: boolean;
  canToggleStatus?: boolean;
}

const STATUS_COLORS: Record<string, { variant: ComponentProps<typeof Badge>["variant"]; color: string }> = {
  completada: { variant: "default", color: "text-emerald-600" },
  pendiente: { variant: "secondary", color: "text-amber-600" },
  cancelada: { variant: "destructive", color: "text-red-600" },
};

const STATUS_LABELS: Record<string, string> = {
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

const PAYMENT_ICONS: Record<string, LucideIcon> = {
  efectivo: DollarSign,
  transferencia: CreditCard,
  tarjeta: CreditCard,
  qr: CreditCard,
  credito: CreditCard,
  cheque: CreditCard,
  mixto: CreditCard,
};

export function SalesMobileView({
  sales,
  isLoading,
  emptyMessage = "No hay ventas registradas",
  onEdit,
  onDelete,
  onView,
  onCancel,
  canEdit = true,
  canDelete = true,
  canViewDetails = true,
  canToggleStatus = true,
}: SalesMobileViewProps) {
  return (
    <div className="space-y-4">
      {isLoading ? (
        <Card>
          <CardContent className="p-6 text-center">
            <div className="flex items-center justify-center gap-2">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <span className="text-muted-foreground" aria-live="polite">Cargando ventas…</span>
            </div>
          </CardContent>
        </Card>
      ) : sales.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">{emptyMessage}</p>
          </CardContent>
        </Card>
      ) : (
        sales.map((sale) => {
          const canEditSale = sale.status !== "cancelada";
          const canDeleteSale = sale.status !== "completada";
          const statusInfo = STATUS_COLORS[sale.status] || {
            variant: "outline",
            color: "text-slate-600",
          };
          const PaymentIcon = PAYMENT_ICONS[sale.paymentMethod] || CreditCard;

          return (
            <Card
              key={sale.id}
              className="border-2 hover:shadow-md transition-shadow"
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge
                        variant={statusInfo.variant}
                        className={
                          sale.status === "completada"
                            ? "bg-emerald-500 hover:bg-emerald-600"
                            : sale.status === "pendiente"
                              ? "bg-amber-500 hover:bg-amber-600"
                              : "bg-red-500 hover:bg-red-600"
                        }
                      >
                        {sale.status === "completada" ? (
                          <>
                            <TrendingUp className="h-3 w-3 mr-1" />
                            Completada
                          </>
                        ) : sale.status === "pendiente" ? (
                          <>
                            <Clock className="h-3 w-3 mr-1" />
                            Pendiente
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 mr-1" />
                            Cancelada
                          </>
                        )}
                      </Badge>
                      {sale.payments && sale.payments.length > 1 ? (
                        <Badge variant="outline" className="font-normal">
                          <PaymentIcon className="h-3 w-3 mr-1" />
                          Mixto ({sale.payments.map((p) => `${PAYMENT_METHOD_LABELS[p.method] || p.method} ${formatCurrency(p.amount)}`).join(" + ")})
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="font-normal">
                          <PaymentIcon className="h-3 w-3 mr-1" />
                          {sale.payments && sale.payments.length === 1
                            ? `${PAYMENT_METHOD_LABELS[sale.payments[0].method] || sale.payments[0].method} ${formatCurrency(sale.payments[0].amount)}`
                            : `${PAYMENT_METHOD_LABELS[sale.paymentMethod] || sale.paymentMethod} ${formatCurrency(sale.total)}`}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {canViewDetails && (
                        <DropdownMenuItem
                          onClick={() => onView(sale)}
                          className="text-blue-600 focus:text-blue-700 focus:bg-blue-50 dark:focus:bg-blue-900/20"
                        >
                          <Eye className="h-4 w-4 mr-2 text-blue-600" />
                          Ver detalle
                        </DropdownMenuItem>
                      )}
                      {canEditSale && sale.status !== "cancelada" && (
                        <DropdownMenuItem
                          onClick={() => onEdit(sale)}
                          className="text-amber-600 focus:text-amber-700 focus:bg-amber-50 dark:focus:bg-amber-900/20"
                        >
                          <Pencil className="h-4 w-4 mr-2 text-amber-600" />
                          Editar
                        </DropdownMenuItem>
                      )}
                      {canToggleStatus && sale.status !== "cancelada" && (
                        <DropdownMenuItem
                          onClick={() => onCancel(sale)}
                          className="text-red-600 focus:text-red-700 focus:bg-red-50 dark:focus:bg-red-900/20"
                        >
                          <XCircle className="h-4 w-4 mr-2 text-red-600" />
                          Anular venta
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="space-y-2 mb-3">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">Cliente:</span>
                    <span className="font-medium truncate">
                      {sale.client
                        ? `${sale.client.firstName} ${sale.client.lastName}`
                        : sale.clientName || "N/A"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">Vendedor:</span>
                    <span className="font-medium truncate">
                      {sale.seller
                        ? `${sale.seller.firstName} ${sale.seller.lastName}`
                        : sale.sellerName || "N/A"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <ShoppingCart className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">Sucursal:</span>
                    <span className="font-medium truncate">
                      {sale.branchName || "Sin sucursal"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">Fecha:</span>
                    <span className="font-medium">
                      {formatDate(sale.date)} - {formatTime(sale.date)}
                    </span>
                  </div>
                </div>

                {/* Detalles Financieros */}
                <div className="pt-3 border-t space-y-2">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal:</span>
                      <span className="font-medium">
                        {formatCurrency(sale.subtotal || 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">IVA:</span>
                      <span className="font-medium text-blue-600">
                        {formatCurrency(sale.tax || 0)}
                      </span>
                    </div>
                    {sale.discount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Descuento:
                        </span>
                        <span className="font-medium text-red-600">
                          -{formatCurrency(sale.discount)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t">
                  <span className="text-sm text-muted-foreground">
                    Total de venta
                  </span>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-emerald-600" />
                    <span className={`text-lg font-bold text-emerald-600`}>
                      {formatCurrency(sale.total)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
