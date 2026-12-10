"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CreditCard,
  Eye,
  Phone,
  Trash2,
  XCircle,
} from "lucide-react";
import type { StoreAdminOrder } from "./types";
import {
  formatCurrency,
  formatDate,
  getBusinessStatusMeta,
  isNotDeliveredByStock,
  isPartialDelivery,
  buildWhatsAppUrl,
  buildOrderWhatsAppMessage,
} from "./utils";

interface OrderListTableProps {
  orders: StoreAdminOrder[];
  paginatedOrders: StoreAdminOrder[];
  isLoading: boolean;
  canEditModule: boolean;
  updatingOrderId: string | null;
  onView: (order: StoreAdminOrder) => void;
  onProcess: (order: StoreAdminOrder) => void;
  onCancel: (order: StoreAdminOrder) => void;
  onDelete: (orderId: string) => void;
}

export function OrderListTable({
  orders,
  paginatedOrders,
  isLoading,
  canEditModule,
  updatingOrderId,
  onView,
  onProcess,
  onCancel,
  onDelete,
}: OrderListTableProps) {
  return (
    <div className="rounded-2xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Codigo</TableHead>
            <TableHead>Cliente</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Entrega</TableHead>
            <TableHead>Estado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                Cargando pedidos...
              </TableCell>
            </TableRow>
          ) : orders.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                No hay pedidos.
              </TableCell>
            </TableRow>
          ) : (
            paginatedOrders.map((order) => {
              const businessMeta = getBusinessStatusMeta(order.businessStatus);
              return (
                <TableRow key={order.id} className="align-top">
                  <TableCell className="min-w-[120px]">
                    <div className="space-y-1">
                      <p className="font-mono font-medium text-lg">{order.code}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="min-w-[220px]">
                    <div className="space-y-1">
                      <p className="font-medium">{order.customerName}</p>
                      <p className="text-sm text-muted-foreground">
                        {order.customerEmail}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.customerPhone || "Sin telefono"}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <p className="font-semibold">{formatCurrency(order.total)}</p>
                      <p className="text-xs text-muted-foreground">
                        Subtotal {formatCurrency(order.subtotal)}
                      </p>
                      {order.tax > 0 ? (
                        <p className="text-xs text-muted-foreground">
                          Envio {formatCurrency(order.tax)}
                        </p>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <Badge variant="outline">
                        {order.deliveryMethod === "delivery"
                          ? "Envio"
                          : "Recojo en tienda"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <Badge
                        variant={businessMeta.variant}
                        className={businessMeta.className}
                      >
                        {businessMeta.label}
                      </Badge>
                      {isNotDeliveredByStock(order) ? (
                        <Badge
                          variant="destructive"
                          className="text-xs"
                        >
                          No entregado por stock
                        </Badge>
                      ) : null}
                      {isPartialDelivery(order) ? (
                        <Badge
                          variant="secondary"
                          className="bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        >
                          Entrega parcial
                        </Badge>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <TooltipProvider delayDuration={200}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Ver detalles del pedido"
                              className="h-8 w-8"
                              onClick={() => onView(order)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Ver detalles del pedido</TooltipContent>
                        </Tooltip>
                        {order.businessStatus !== "completed" && order.businessStatus !== "cancelled" && buildWhatsAppUrl(order.customerPhone) ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" asChild>
                                <a
                                  aria-label="Contactar al cliente por WhatsApp"
                                  href={buildWhatsAppUrl(
                                    order.customerPhone,
                                    buildOrderWhatsAppMessage(order),
                                  ) || "#"}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <Phone className="h-4 w-4" />
                                </a>
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>WhatsApp cliente</TooltipContent>
                          </Tooltip>
                        ) : null}

                        {order.businessStatus === "pending" && (
                          <>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label="Procesar envío o entrega"
                                  className="h-8 w-8 text-primary"
                                  disabled={!canEditModule || updatingOrderId === order.id}
                                  onClick={() => onProcess(order)}
                                >
                                  <CreditCard className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Procesar envio/entrega</TooltipContent>
                            </Tooltip>

                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label="Cancelar pedido"
                                  className="h-8 w-8 text-primary"
                                  disabled={!canEditModule || updatingOrderId === order.id}
                                  onClick={() => void onCancel(order)}
                                >
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Cancelar pedido</TooltipContent>
                            </Tooltip>
                          </>
                        )}

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Eliminar pedido"
                              className="h-8 w-8 text-red-600"
                              disabled={!canEditModule || updatingOrderId === order.id}
                              onClick={() => void onDelete(order.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Eliminar pedido</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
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
